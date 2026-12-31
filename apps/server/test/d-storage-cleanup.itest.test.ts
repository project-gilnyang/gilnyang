// 👤 담당: D — 업로드 정리 Cron의 DB 조회(findReferencedKeys) 실제 DB 시험
// ⚠️ 공용 개발 DB · 운영 DB에서는 실행하지 않아요. 로컬 임시 DB에서만 실행해요.
//
// 무엇을 확인하나:
// - 프로필 · 밥자리(지금 쓰는 사진, 수정으로 뺀 사진, 삭제한 밥자리 사진) · 승급 증빙 키는 "쓰는 중"으로 나오고,
//   어디에도 없는 키만 빠지는지.
// - 진짜 repository + 가짜 S3로 Cron을 돌렸을 때 어디에도 없는 키만 지우려 하는지.
// - 1,000개 키를 한 번에 물어도 되는지(S3 목록 한 쪽 크기).
//
// 실행 방법(apps/server, 로컬 PostgreSQL 예: Postgres.app — PostGIS 필요):
//   1) createdb -h localhost gilnyang_d_$(date +%s)_itest
//   2) pnpm exec prisma db migrate --db <url> --no-advance-ref
//   3) RUN_D_LOCAL_ITEST=1 ITEST_DATABASE_URL=postgresql://<사용자>@localhost:5432/<이름>_itest \
//        pnpm exec vitest run test/d-storage-cleanup.itest.test.ts
//   4) dropdb -h localhost <이름>_itest
//
// 안전장치(d-guardian-concurrency.itest.test.ts와 같아요. 하나라도 어기면 쓰기 전에 중단):
// - 플래그는 D 로컬 전용 RUN_D_LOCAL_ITEST. .env.development를 읽지 않고 ITEST_DATABASE_URL만 받아요.
// - 호스트는 localhost · 127.0.0.1만, current_database()가 `_itest`로 끝나야 해요(SSM 포트포워딩 공용 DB 차단).
// - 시험 데이터는 provider='itest-d-cleanup' 사용자에 묶고, 시작 · 끝에 그것만 지워요.
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../src/database/prisma.service.js';
import { StorageCleanupRepository } from '../src/storage-cleanup/storage-cleanup.repository.js';
import { StorageCleanupScheduler } from '../src/storage-cleanup/storage-cleanup.scheduler.js';

const RUN = process.env.RUN_D_LOCAL_ITEST === '1';
const DB_NAME_SUFFIX = '_itest';
const PROVIDER = 'itest-d-cleanup';

function readLocalDatabaseUrl(): string {
  const url = process.env.ITEST_DATABASE_URL;
  if (!url) throw new Error('ITEST_DATABASE_URL이 필요해요(로컬 임시 DB).');
  const host = new URL(url).hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') {
    throw new Error(`로컬 DB만 허용해요. 받은 호스트: ${host}`);
  }
  return url;
}

async function assertItestDatabase(prisma: PrismaService): Promise<void> {
  const plan = prisma.db.raw.sql`SELECT current_database() AS name`
    .returnsRow({ name: 'pg/text@1' })
    .build();
  const rows = await prisma.db.query(plan).toArray();
  const name = rows[0]?.name;
  if (typeof name !== 'string' || !name.endsWith(DB_NAME_SUFFIX)) {
    throw new Error(
      `DB 이름이 '${DB_NAME_SUFFIX}'로 끝나지 않아 중단해요(받은 이름: ${String(name)}).`,
    );
  }
}

describe.skipIf(!RUN)('업로드 정리 Cron — 실제 DB 조회 (로컬 _itest DB)', () => {
  let prisma: PrismaService;
  let repository: StorageCleanupRepository;
  const runId = randomUUID().slice(0, 8);
  let userId = 0;
  const key = (folder: string, name: string) => `private/${folder}/${userId}/${runId}-${name}.webp`;
  let keys: Record<
    'profile' | 'spotLive' | 'spotRemoved' | 'spotDeleted' | 'evidence' | 'unused',
    string
  >;

  async function cleanup(): Promise<void> {
    const db = prisma.db.orm.public;
    const users = await db.User.where({ provider: PROVIDER }).select('id').all();
    const ids = users.map((u) => u.id);
    if (ids.length === 0) return;
    const spots = await db.FeedingSpot.where((s) => s.authorId.in(ids))
      .select('id')
      .all();
    const spotIds = spots.map((s) => s.id);
    if (spotIds.length > 0) {
      await db.FeedingSpotImage.where((i) => i.spotId.in(spotIds)).deleteAndCount();
      await db.FeedingSpot.where((s) => s.id.in(spotIds)).deleteAndCount();
    }
    await db.GuardianApplication.where((a) => a.userId.in(ids)).deleteAndCount(); // 증빙 사진 행은 CASCADE
    await db.User.where({ provider: PROVIDER }).deleteAndCount();
  }

  beforeAll(async () => {
    prisma = new PrismaService({ get: () => readLocalDatabaseUrl() } as never);
    try {
      await assertItestDatabase(prisma);
    } catch (error) {
      await prisma.db.close();
      throw error;
    }
    repository = new StorageCleanupRepository(prisma);
    await cleanup();

    const db = prisma.db.orm.public;
    const user = await db.User.create({
      provider: PROVIDER,
      socialId: runId,
      nickname: `cl${runId}`.slice(0, 10),
      role: 'GUARDIAN_BUTLER',
      status: 'ACTIVE',
    });
    userId = user.id;
    keys = {
      profile: key('profile', 'profile'),
      spotLive: key('spot', 'live'),
      spotRemoved: key('spot', 'removed'),
      spotDeleted: key('spot', 'deleted'),
      evidence: key('evidence', 'evidence'),
      unused: key('spot', 'unused'),
    };
    await db.User.where({ id: userId }).update({ profileImageUrl: keys.profile });

    const spotFields = {
      authorId: userId,
      alias: 'itest 정리',
      lat: 37.5,
      lng: 127,
      regionName: '성동구 성수동1가',
      address: '서울 성동구 itest',
    };
    const liveSpot = await db.FeedingSpot.create(spotFields);
    await db.FeedingSpotImage.create({
      spotId: liveSpot.id,
      imageUrl: keys.spotLive,
      sortOrder: 1,
    });
    await db.FeedingSpotImage.create({
      spotId: liveSpot.id,
      imageUrl: keys.spotRemoved,
      sortOrder: 2,
      deletedAt: new Date(), // 수정으로 뺀 사진
    });
    const deletedSpot = await db.FeedingSpot.create({ ...spotFields, deletedAt: new Date() });
    await db.FeedingSpotImage.create({
      spotId: deletedSpot.id,
      imageUrl: keys.spotDeleted,
      sortOrder: 1,
    });

    const application = await db.GuardianApplication.create({
      userId,
      intro: 'itest 업로드 정리 시험용 소개글입니다.',
      status: 'REJECTED',
    });
    await db.GuardianApplicationImage.create({
      applicationId: application.id,
      imageUrl: keys.evidence,
      sortOrder: 1,
    });
  }, 60_000);

  afterAll(async () => {
    if (!repository) return;
    await cleanup();
    await prisma.db.close();
  }, 60_000);

  it('DB에 키가 있는 사진은 모두 "쓰는 중", 어디에도 없는 키만 빠져요', async () => {
    const referenced = await repository.findReferencedKeys(Object.values(keys));
    expect([...referenced].sort()).toEqual(
      [keys.profile, keys.spotLive, keys.spotRemoved, keys.spotDeleted, keys.evidence].sort(),
    );
  });

  it('빈 목록이면 DB에 묻지 않고 빈 결과예요', async () => {
    expect((await repository.findReferencedKeys([])).size).toBe(0);
  });

  it('1,000개 키를 한 번에 물어도 돼요', async () => {
    const many = Array.from({ length: 999 }, (_, i) => key('spot', `none-${i}`));
    const referenced = await repository.findReferencedKeys([...many, keys.spotLive]);
    expect([...referenced]).toEqual([keys.spotLive]);
  });

  it('진짜 DB 조회 + 가짜 S3로 Cron을 돌리면 어디에도 없는 키만 지우려 해요', async () => {
    const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const listed = Object.values(keys).map((k) => ({ key: k, lastModified: old }));
    const s3 = {
      listObjectsPage: vi.fn(async (_v: string, prefix: string) => ({
        objects: listed.filter((o) => o.key.startsWith(prefix)),
      })),
      deleteObjects: vi.fn(async () => []),
    };
    const scheduler = new StorageCleanupScheduler(
      repository,
      s3 as never,
      {
        get: () => 'production',
      } as never,
    );
    await scheduler.run(new Date());
    const deleted = s3.deleteObjects.mock.calls.flatMap(
      (call) => (call as unknown[])[1] as string[],
    );
    expect(deleted).toEqual([keys.unused]);
  });
});
