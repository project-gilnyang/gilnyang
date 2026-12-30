// 👤 담당: D — 승급 A(코드 승급)와 승급 B 승인(approve)이 동시에 겹칠 때 DB 통합 테스트
// ⚠️ 공용 개발 DB · 운영 DB에서는 실행하지 않아요. 로컬 임시 DB에서만 실행해요.
//
// 무엇을 확인하나(2026-12-23 approve 순서를 promote → setInitial로 바꾼 이유):
// - 지금 순서: 코드 승급이 users 행을 잠근 사이 승인이 들어와도 교착 없이 기다리고,
//   코드 승급이 커밋되면 승인은 promote가 false라 409 APPLICATION_STATE_CHANGED로 롤백돼요.
// - 예전 순서(setInitial → promote)를 같은 tx 안에서 흉내 내면 실제로 교착(40P01)이 나는지도 봐요.
// - 탈퇴 정리 removeAllByUser(2026-12-24): 신청 행 삭제와, 커밋 뒤에만 S3 삭제(가짜 S3)가 불리는지 · 롤백이면 안 불리는지.
//   2026-12-30: 커밋 뒤 증빙 폴더(private/evidence/{userId}/) 정리도 불리는지, 신청이 없어도 폴더 정리는 하는지.
//
// 실행 방법(apps/server, 로컬 PostgreSQL 예: Postgres.app — PostGIS 필요):
//   1) createdb -h localhost gilnyang_d_$(date +%s)_itest
//   2) DATABASE_URL=<url> pnpm exec prisma db migrate --db <url> --no-advance-ref
//   3) RUN_D_LOCAL_ITEST=1 ITEST_DATABASE_URL=postgresql://<사용자>@localhost:5432/<이름>_itest \
//        pnpm exec vitest run test/d-guardian-concurrency.itest.test.ts
//   4) dropdb -h localhost <이름>_itest
//
// 안전장치(E의 e-invite-consume.itest.test.ts와 같아요. 하나라도 어기면 쓰기 전에 중단):
// - 플래그는 D 로컬 전용 RUN_D_LOCAL_ITEST예요. RUN_DB_ITEST(공용 DB용)로는 실행되지 않아요.
// - .env.development를 읽지 않고 ITEST_DATABASE_URL만 받아요. 호스트는 localhost · 127.0.0.1만.
// - SSM 포트포워딩한 공용 DB도 localhost로 보이므로 current_database()가 `_itest`로 끝나는지 다시 확인해요.
// - 테스트 데이터는 provider='itest-d-local' 사용자 · 'itest-d-local-' 운영자에 묶고, 시작 · 끝에 그것만 지워요.
import { randomInt, randomUUID } from 'node:crypto';

import { ConflictException } from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaService } from '../src/database/prisma.service.js';
import { GuardianRepository } from '../src/guardian/guardian.repository.js';
import { GuardianApplicationService } from '../src/guardian/guardian.service.js';
import { InviteCodesRepository } from '../src/invite-codes/invite-codes.repository.js';
import { InviteCodeService } from '../src/invite-codes/invite-codes.service.js';
import type { NeighborhoodSearchService } from '../src/neighborhoods/neighborhood-search.service.js';
import { NeighborhoodRepository } from '../src/neighborhoods/neighborhoods.repository.js';
import { NeighborhoodService } from '../src/neighborhoods/neighborhoods.service.js';
import { NotificationsRepository } from '../src/notifications/notifications.repository.js';
import { NotificationService } from '../src/notifications/notifications.service.js';
import type { ImageUrlService } from '../src/uploads/image-url.service.js';
import type { S3StorageService } from '../src/uploads/s3-storage.service.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersService } from '../src/users/users.service.js';

const RUN = process.env.RUN_D_LOCAL_ITEST === '1';
const DB_NAME_SUFFIX = '_itest';
const PROVIDER = 'itest-d-local';
const ADMIN_EMAIL_PREFIX = 'itest-d-local-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// 카카오(verifyRegion) 대신 쓰는 확인된 동네 — 코드 승급 쪽 / 승급 B 신청 쪽을 다르게 둬서 누가 저장했는지 구분해요
const CODE_REGION = {
  regionCode: '1144012400',
  regionName: '마포구 연남동',
  lat: 37.5644,
  lng: 126.922,
};
const APPLY_REGION = {
  regionCode: '1120011400',
  regionName: '성동구 성수동1가',
  lat: 37.54,
  lng: 127.05,
};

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

function randomCode(): string {
  const pick = () =>
    Array.from({ length: 4 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
  return `GN-${pick()}-${pick()}`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 열고 닫을 수 있는 문 — 코드 승급 tx를 users 행을 잠근 채로 멈춰 두는 데 써요 */
function gate() {
  let open!: () => void;
  const opened = new Promise<void>((resolve) => (open = resolve));
  return { open, opened };
}

/** promise가 아직 끝나지 않았는지 */
async function isPending(promise: Promise<unknown>): Promise<boolean> {
  const marker = Symbol('pending');
  const winner = await Promise.race([
    promise.then(
      () => null,
      () => null,
    ),
    Promise.resolve(marker),
  ]);
  return winner === marker;
}

describe.runIf(RUN)('D 승급 A × 승급 B 승인 동시성 (로컬 임시 DB)', () => {
  let prisma: PrismaService;
  let usersService: UsersService;
  let neighborhoodService: NeighborhoodService;
  let inviteCodes: InviteCodeService;
  let guardianRepository: GuardianRepository;
  const runId = randomUUID().slice(0, 8);
  let seq = 0;

  // 코드 승급의 promote 직후에 멈출 문. 테스트마다 새로 만들어요.
  let hold: ReturnType<typeof gate> | null = null;
  let codePromoted: ReturnType<typeof gate> = gate();

  async function cleanup() {
    const db = prisma.db.orm.public;
    const users = await db.User.where({ provider: PROVIDER }).select('id').all();
    const userIds = users.map((u) => u.id);
    const admins = await db.Admin.where((a) => a.email.like(`${ADMIN_EMAIL_PREFIX}%`))
      .select('id')
      .all();
    const adminIds = admins.map((a) => a.id);
    if (userIds.length > 0) {
      await db.Notification.where((n) => n.userId.in(userIds)).deleteAndCount();
      await db.UserNeighborhood.where((n) => n.userId.in(userIds)).deleteAndCount();
      const apps = await db.GuardianApplication.where((a) => a.userId.in(userIds))
        .select('id')
        .all();
      const appIds = apps.map((a) => a.id);
      if (appIds.length > 0) {
        await db.GuardianApplicationNeighborhood.where((n) =>
          n.applicationId.in(appIds),
        ).deleteAndCount();
        await db.GuardianApplicationImage.where((i) => i.applicationId.in(appIds)).deleteAndCount();
        await db.GuardianApplication.where((a) => a.id.in(appIds)).deleteAndCount();
      }
      await db.InviteCode.where((c) => c.issuerUserId.in(userIds)).deleteAndCount();
      await db.InviteCode.where((c) => c.usedByUserId.in(userIds)).deleteAndCount();
    }
    if (adminIds.length > 0) {
      await db.InviteCode.where((c) => c.issuerAdminId.in(adminIds)).deleteAndCount();
    }
    if (userIds.length > 0) await db.User.where({ provider: PROVIDER }).deleteAndCount();
    if (adminIds.length > 0) await db.Admin.where((a) => a.id.in(adminIds)).deleteAndCount();
  }

  async function createUser(role: 'BUTLER' | 'GUARDIAN_BUTLER' = 'BUTLER') {
    seq += 1;
    return prisma.db.orm.public.User.create({
      provider: PROVIDER,
      socialId: `${runId}-${seq}`,
      nickname: `id${runId.slice(0, 4)}${seq}`.slice(0, 10),
      role,
      status: 'ACTIVE',
    });
  }

  async function createAdmin() {
    seq += 1;
    return prisma.db.orm.public.Admin.create({
      email: `${ADMIN_EMAIL_PREFIX}${runId}-${seq}@example.invalid`,
      passwordHash: 'itest-not-a-real-hash',
    });
  }

  /** 승급 B 신청이 심사 중인 집사 + 그 사람에게 줄 수호집사 초대 코드 + 심사할 운영자 */
  async function arrange() {
    const issuer = await createUser('GUARDIAN_BUTLER');
    const user = await createUser();
    const admin = await createAdmin();
    const invite = await prisma.db.orm.public.InviteCode.create({
      code: randomCode(),
      issuerType: 'USER',
      issuerUserId: issuer.id,
    });
    const applicationId = await prisma.db.transaction((tx) =>
      guardianRepository.createApplication(tx, {
        userId: user.id,
        intro: '연남동 골목에서 2년째 고양이 세 마리 밥을 챙기고 있어요.',
        imageKeys: [`private/evidence/${user.id}/${randomUUID()}.webp`],
        regions: [APPLY_REGION],
      }),
    );
    return { issuer, user, admin, invite, applicationId };
  }

  /** S3 삭제 요청을 기록만 하는 가짜 (로컬 테스트는 S3에 닿지 않아요) */
  const s3Deletes: { visibility: string; keys: string[] }[] = [];
  const s3PrefixDeletes: { visibility: string; prefix: string }[] = [];
  const fakeS3 = {
    deleteObjects: async (visibility: string, keys: string[]) => {
      s3Deletes.push({ visibility, keys });
      return [];
    },
    deleteByPrefix: async (visibility: string, prefix: string) => {
      s3PrefixDeletes.push({ visibility, prefix });
      return [];
    },
  } as unknown as S3StorageService;

  function buildService() {
    const fakeSearch = {
      verifyRegion: async (regionCode: string) =>
        regionCode === CODE_REGION.regionCode ? CODE_REGION : null,
    } as unknown as NeighborhoodSearchService;
    return new GuardianApplicationService(
      guardianRepository,
      new NotificationService(new NotificationsRepository(prisma), {
        sendToUser: async () => undefined, // 이 시험은 알림함 저장만 봐요(웹 푸시는 보내지 않아요).
      } as never),
      usersService,
      neighborhoodService,
      inviteCodes,
      prisma,
      fakeSearch,
      fakeS3,
    );
  }

  async function readState(userId: number, applicationId: number) {
    const db = prisma.db.orm.public;
    const user = await db.User.first({ id: userId });
    const neighborhoods = await db.UserNeighborhood.where({ userId }).all();
    const application = await db.GuardianApplication.first({ id: applicationId });
    const promotionResults = await db.Notification.where({
      userId,
      type: 'PROMOTION_RESULT',
    }).all();
    return { user, neighborhoods, application, promotionResults };
  }

  beforeAll(async () => {
    prisma = new PrismaService({ get: () => readLocalDatabaseUrl() } as never);
    try {
      await assertItestDatabase(prisma);
    } catch (error) {
      await prisma.db.close();
      throw error;
    }
    usersService = new UsersService(new UsersRepository(prisma), {} as ImageUrlService);
    // 코드 승급(INVITE_CODE)의 promote 직후 — users 행을 잠근 채로 — 문이 열릴 때까지 멈춰요
    const realPromote = usersService.promote.bind(usersService);
    usersService.promote = async (tx, userId, type) => {
      const result = await realPromote(tx, userId, type);
      if (type === 'INVITE_CODE' && hold) {
        codePromoted.open();
        await hold.opened;
      }
      return result;
    };
    neighborhoodService = new NeighborhoodService(new NeighborhoodRepository(prisma));
    inviteCodes = new InviteCodeService(
      new InviteCodesRepository(),
      new NotificationService(new NotificationsRepository(prisma), {
        sendToUser: async () => undefined, // 이 시험은 알림함 저장만 봐요(웹 푸시는 보내지 않아요).
      } as never),
    );
    guardianRepository = new GuardianRepository();
    await cleanup();
  }, 60_000);

  afterAll(async () => {
    if (!guardianRepository) return;
    await cleanup();
    const left = await prisma.db.orm.public.User.where({ provider: PROVIDER }).all();
    console.log(`[정리] 남은 ${PROVIDER} 사용자: ${left.length}명`);
    await prisma.db.close();
  }, 60_000);

  it('지금 순서: 코드 승급이 잠근 사이 들어온 승인은 기다렸다가 409로 롤백, 교착 없음', async () => {
    const service = buildService();
    const { issuer, user, admin, invite, applicationId } = await arrange();
    hold = gate();
    codePromoted = gate();

    // ① 코드 승급 시작 → promote까지 하고 멈춤(users 행 잠금 유지)
    const codePromise = service.promoteByCode(
      { id: user.id, role: 'BUTLER', status: 'ACTIVE' },
      {
        code: invite.code,
        neighborhoods: [{ regionCode: CODE_REGION.regionCode, regionName: '연남동' }],
      },
    );
    await codePromoted.opened;

    // ② 그 사이 운영자가 승인 — 신청자 확인은 아직 BUTLER로 보여서 통과하고 promote에서 기다려요
    const approvePromise = prisma.db.transaction((tx) =>
      service.approve(tx, applicationId, admin.id),
    );
    await sleep(500);
    expect(await isPending(approvePromise)).toBe(true);

    // ③ 코드 승급을 이어서 커밋
    hold.open();
    hold = null;
    await expect(codePromise).resolves.toBeUndefined();

    // ④ 승인은 promote가 false → 409 APPLICATION_STATE_CHANGED (교착 · 500 아님)
    const error = await approvePromise.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      code: ERROR_CODE.APPLICATION_STATE_CHANGED,
    });

    // ⑤ 남은 데이터: 코드 승급 결과만, 승인은 통째로 롤백
    const state = await readState(user.id, applicationId);
    expect(state.user).toMatchObject({ role: 'GUARDIAN_BUTLER', promotionType: 'INVITE_CODE' });
    expect(state.neighborhoods.map((n) => n.regionCode)).toEqual([CODE_REGION.regionCode]);
    expect(state.neighborhoods[0]).toMatchObject({ regionName: '마포구 연남동', slot: 1 });
    expect(state.application?.status).toBe('PENDING');
    expect(state.application?.reviewedByAdminId ?? null).toBeNull();
    expect(state.promotionResults).toHaveLength(0);
    const code = await prisma.db.orm.public.InviteCode.first({ id: invite.id });
    expect(code).toMatchObject({ status: 'USED', usedByUserId: user.id });

    // 덤: 커밋 후 발급자에게 INVITE_USED 1번 (afterCommit은 비동기라 잠깐 기다려요)
    await sleep(300);
    const used = await prisma.db.orm.public.Notification.where({
      userId: issuer.id,
      type: 'INVITE_USED',
    }).all();
    expect(used).toHaveLength(1);
  }, 30_000);

  it('예전 순서(setInitial → promote)를 흉내 내면 같은 상황에서 교착(40P01)이 나요', async () => {
    const service = buildService();
    const { user, admin, invite, applicationId } = await arrange();
    hold = gate();
    codePromoted = gate();

    const codePromise = service.promoteByCode(
      { id: user.id, role: 'BUTLER', status: 'ACTIVE' },
      {
        code: invite.code,
        neighborhoods: [{ regionCode: CODE_REGION.regionCode, regionName: '연남동' }],
      },
    );
    await codePromoted.opened;

    // 예전 approve: 승인 표시 → setInitial(동네 행 INSERT) → promote(users 행 대기)
    const oldApprovePromise = prisma.db.transaction(async (tx) => {
      await guardianRepository.approvePending(tx, applicationId, admin.id);
      await neighborhoodService.setInitial(tx, user.id, [{ slot: 1, ...APPLY_REGION }]);
      return usersService.promote(tx, user.id, 'EVIDENCE');
    });
    await sleep(500);
    expect(await isPending(oldApprovePromise)).toBe(true);

    // 코드 승급이 이어서 setInitial(같은 user_id · slot 1 INSERT) → 서로 기다림 → PostgreSQL이 한쪽을 끊어요
    hold.open();
    hold = null;
    const results = await Promise.allSettled([codePromise, oldApprovePromise]);
    const reasons = results
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      .map((r) => r.reason as { message?: string; sqlState?: string; cause?: { code?: string } });
    console.log(
      '[예전 순서 결과]',
      results.map((r) => r.status),
      reasons.map((r) => ({ sqlState: r.sqlState, code: r.cause?.code, message: r.message })),
    );
    const deadlocked = reasons.some(
      (r) =>
        r.sqlState === '40P01' || r.cause?.code === '40P01' || /deadlock/i.test(r.message ?? ''),
    );
    expect(deadlocked).toBe(true);
  }, 30_000);
  it('탈퇴 정리: 신청 · 사진 · 동네 행을 지우고, 커밋된 뒤에만 사진 키 삭제와 증빙 폴더 정리를 불러요', async () => {
    const service = buildService();
    const { user, applicationId } = await arrange();
    const db = prisma.db.orm.public;
    const keys = (await db.GuardianApplicationImage.where({ applicationId }).all()).map(
      (image) => image.imageUrl,
    );
    expect(keys).toHaveLength(1);
    const prefix = `private/evidence/${user.id}/`;
    s3Deletes.length = 0;
    s3PrefixDeletes.length = 0;

    // 롤백: 행은 그대로, S3 삭제도 없음
    await expect(
      prisma.db.transaction(async (tx) => {
        await service.removeAllByUser(tx, user.id);
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    expect(await db.GuardianApplication.first({ id: applicationId })).not.toBeNull();
    expect(s3Deletes).toHaveLength(0);
    expect(s3PrefixDeletes).toHaveLength(0);

    // 커밋: 행이 모두 지워지고 S3 삭제가 1번 · 폴더 정리가 1번
    await prisma.db.transaction((tx) => service.removeAllByUser(tx, user.id));
    expect(await db.GuardianApplication.where({ userId: user.id }).all()).toHaveLength(0);
    expect(await db.GuardianApplicationImage.where({ applicationId }).all()).toHaveLength(0);
    expect(await db.GuardianApplicationNeighborhood.where({ applicationId }).all()).toHaveLength(0);
    // afterCommit은 커밋 직후 비동기로 돌아요. 잠깐 기다려요.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(s3Deletes).toEqual([{ visibility: 'private', keys }]);
    expect(s3PrefixDeletes).toEqual([{ visibility: 'private', prefix }]);

    // 신청이 없는 사람: 키 삭제는 없고, 올리기만 한 사진을 위해 폴더 정리는 해요
    s3Deletes.length = 0;
    s3PrefixDeletes.length = 0;
    await prisma.db.transaction((tx) => service.removeAllByUser(tx, user.id));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(s3Deletes).toHaveLength(0);
    expect(s3PrefixDeletes).toEqual([{ visibility: 'private', prefix }]);
  });
});
