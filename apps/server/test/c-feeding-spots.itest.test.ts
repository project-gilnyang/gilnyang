// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 canView · nearby · 누적 급식 수 · 등록 · 삭제 · 수정 통합 테스트 (공용 개발 DB, SSM 터널 필요)
// 📍 이 파일: apps/server/test/c-feeding-spots.itest.test.ts
// 🔨 상태: 구현(2026-12-22) · 등록 · 삭제 · 수정 시험 추가(2026-12-28). 실행 결과는 PR에 적어요.
// 🔗 협력 및 연결 — feeding-spots/spot-core.service.ts, feeding-spots.service.ts, feeding-spots.repository.ts, spot-create.service.ts, neighborhoods(3km 확인)
// 📚 근거 — 03 §6.2 · §6.4 · §6.5 · §6.10.
// ══════════════════════════════════════════════════════════════
// 실행: apps/server에서 RUN_DB_ITEST=1 pnpm exec vitest run test/c-feeding-spots.itest.test.ts
// RUN_DB_ITEST가 없으면 건너뛰어요(CI에서는 실행하지 않음).
// 테스트마다 트랜잭션 안에서 데이터를 넣고 항상 롤백해서 DB에 남지 않아요(ID 번호는 건너뜀).
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { nowKst, todayKst } from '@gilnyang/shared';

import { CareLogsRepository } from '../src/care-logs/care-logs.repository.js';
import { CareLogService } from '../src/care-logs/care-logs.service.js';

import type { RequestUser } from '../src/common/decorators/req-user.decorator.js';
import type { Tx } from '../src/common/transaction/transaction.types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { FeedingSpotsRepository } from '../src/feeding-spots/feeding-spots.repository.js';
import { SpotService } from '../src/feeding-spots/feeding-spots.service.js';
import type { MapBounds } from '../src/feeding-spots/feeding-spots.types.js';
import { SpotCoreService } from '../src/feeding-spots/spot-core.service.js';
import { SpotDeleteService } from '../src/feeding-spots/spot-delete.service.js';
import { FeedingSosRepository } from '../src/feeding-sos/feeding-sos.repository.js';
import { SosService } from '../src/feeding-sos/feeding-sos.service.js';
import { SpotUpdateService } from '../src/feeding-spots/spot-update.service.js';
import { SpotCreateService } from '../src/feeding-spots/spot-create.service.js';
import type { KakaoLocalClient } from '../src/neighborhoods/kakao-local.client.js';
import { NeighborhoodRepository } from '../src/neighborhoods/neighborhoods.repository.js';
import { NeighborhoodService } from '../src/neighborhoods/neighborhoods.service.js';

const RUN = process.env.RUN_DB_ITEST === '1';
const PROVIDER = 'itest-c';
/** 보는 사람의 활동 동네 중심 */
const HOME = { lat: 37.56, lng: 126.92 };
/** 시험 밥자리를 모두 담는 화면 범위 */
const BOUNDS: MapBounds = { swLat: 37.4, swLng: 126.7, neLat: 37.8, neLng: 127.2 };

function readDatabaseUrl(): string {
  const line = readFileSync(new URL('../.env.development', import.meta.url), 'utf8')
    .split('\n')
    .find((l) => l.startsWith('DATABASE_URL='));
  if (!line) throw new Error('DATABASE_URL not found');
  return line
    .slice('DATABASE_URL='.length)
    .trim()
    .replace(/^["']|["']$/g, '');
}

/** 롤백하려고 일부러 던지는 오류 */
class Rollback extends Error {}

describe.runIf(RUN)('C 밥자리 canView · nearby · 누적 급식 수 · 등록 (공용 개발 DB)', () => {
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  let userSeq = 0;

  beforeAll(() => {
    prisma = new PrismaService({ get: () => readDatabaseUrl() } as never);
  });

  afterAll(async () => {
    const left = await prisma.db.orm.public.User.where({ provider: PROVIDER }).all();
    console.log(`[확인] 남은 itest-c 사용자: ${left.length}명`);
    await prisma.db.close();
  }, 60_000);

  /**
   * 트랜잭션을 열고 끝나면 항상 롤백해요.
   * 저장소의 조회는 원래 트랜잭션 밖(db)에서 실행돼서, 넣은 데이터가 보이도록 조회만 tx로 연결해요.
   */
  async function inRollback(
    run: (ctx: {
      tx: Tx;
      core: SpotCoreService;
      spots: SpotService;
      creator: SpotCreateService;
      remover: SpotDeleteService;
      updater: SpotUpdateService;
    }) => Promise<void>,
  ): Promise<void> {
    const promise = prisma.db.transaction(async (tx: Tx) => {
      const txPrisma = {
        db: {
          orm: tx.orm,
          raw: prisma.db.raw,
          query: (plan: Parameters<Tx['query']>[0]) => tx.query(plan),
          // 등록 서비스의 트랜잭션도 이 tx를 그대로 써서 함께 롤백돼요.
          transaction: (work: (t: Tx) => Promise<unknown>) => work(tx),
        },
      } as unknown as PrismaService;
      const repository = new FeedingSpotsRepository(txPrisma);
      // 카카오는 부르지 않고 정해 둔 주소를 돌려줘요.
      const kakao = {
        coordToAddress: async () => ({
          address_name: '서울 마포구 연남동 itest',
          region_2depth_name: '마포구',
          region_3depth_name: '연남동',
        }),
      } as unknown as KakaoLocalClient;
      const creator = new SpotCreateService(
        txPrisma,
        repository,
        new NeighborhoodService(new NeighborhoodRepository(txPrisma)),
        kakao,
      );
      const updater = new SpotUpdateService(
        txPrisma,
        repository,
        new NeighborhoodService(new NeighborhoodRepository(txPrisma)),
        kakao,
      );
      const core = new SpotCoreService(repository);
      // 삭제가 부르는 D 함수는 진짜를 써요. 수락자가 없는 SOS라 알림은 나가지 않아요.
      const remover = new SpotDeleteService(
        txPrisma,
        repository,
        core,
        new SosService(
          new FeedingSosRepository(txPrisma),
          {} as never,
          txPrisma,
          core,
          {} as never,
          {} as never,
        ),
        new CareLogService(new CareLogsRepository(), txPrisma, core, {} as never),
      );
      await run({
        tx,
        core,
        spots: new SpotService(repository, remover),
        creator,
        remover,
        updater,
      });
      throw new Rollback();
    });
    await expect(promise).rejects.toBeInstanceOf(Rollback);
  }

  async function createUser(tx: Tx, status: 'ACTIVE' | 'SUSPENDED' = 'ACTIVE') {
    userSeq += 1;
    const user = await tx.orm.public.User.create({
      provider: PROVIDER,
      socialId: `${runId}-${userSeq}`,
      nickname: `ic${runId.slice(0, 4)}${userSeq}`.slice(0, 10),
      role: 'GUARDIAN_BUTLER',
      status,
    });
    const viewer: RequestUser = { id: user.id, role: 'GUARDIAN_BUTLER', status };
    return viewer;
  }

  async function addNeighborhood(tx: Tx, userId: number, slot: 1 | 2, at = HOME) {
    await tx.orm.public.UserNeighborhood.create({
      userId,
      slot,
      regionCode: `itest-${slot}`,
      regionName: '마포구 연남동',
      lat: at.lat,
      lng: at.lng,
      lockedUntil: new Date(),
    });
  }

  /** 동네 중심에서 정확히 meters 떨어진 좌표 (PostGIS 측지선 계산) */
  async function pointAway(tx: Tx, meters: number) {
    const plan = prisma.db.raw.sql`
      SELECT ST_Y(p) AS lat, ST_X(p) AS lng
      FROM (
        SELECT ST_Project(
          ST_MakePoint(${HOME.lng}::float8, ${HOME.lat}::float8)::geography,
          ${meters}::float8,
          radians(90)
        )::geometry AS p
      ) t`
      .returnsRow({ lat: 'pg/float8@1', lng: 'pg/float8@1' })
      .build();
    const [row] = await tx.query(plan);
    return { lat: row!.lat, lng: row!.lng };
  }

  async function createSpot(
    tx: Tx,
    authorId: number,
    meters: number,
    options: { isHiddenByAdmin?: boolean; deletedAt?: Date } = {},
  ) {
    const at = await pointAway(tx, meters);
    const spot = await tx.orm.public.FeedingSpot.create({
      authorId,
      alias: `itest ${runId}`,
      lat: at.lat,
      lng: at.lng,
      regionName: '마포구 연남동',
      address: '서울 마포구 연남동 itest',
      isHiddenByAdmin: options.isHiddenByAdmin ?? false,
      deletedAt: options.deletedAt ?? null,
    });
    return {
      id: spot.id,
      authorId,
      lat: at.lat,
      lng: at.lng,
      isHiddenByAdmin: options.isHiddenByAdmin ?? false,
      deletedAt: options.deletedAt ?? null,
    };
  }

  /** 공용 DB의 다른 밥자리를 빼고, 이번에 만든 것 중 지도에 나온 id만 남겨요. */
  async function visibleAmong(spots: SpotService, viewer: RequestUser, ids: number[]) {
    const { pins } = await spots.findVisibleNear(viewer, BOUNDS);
    return pins.map((p) => p.id).filter((id) => ids.includes(id));
  }

  it('3km 경계: 2,999m는 보이고 3,001m는 안 보인다', async () => {
    await inRollback(async ({ tx, core, spots }) => {
      const viewer = await createUser(tx);
      await addNeighborhood(tx, viewer.id, 1);
      const author = await createUser(tx);
      const near = await createSpot(tx, author.id, 2999);
      const far = await createSpot(tx, author.id, 3001);

      expect(await core.canView(viewer, near)).toBe(true);
      expect(await core.canView(viewer, far)).toBe(false);
      expect(await visibleAmong(spots, viewer, [near.id, far.id])).toEqual([near.id]);
    });
  }, 60_000);

  it('동네 2곳 중 하나라도 3km 안이면 보이고, 동네가 없으면 안 보인다', async () => {
    await inRollback(async ({ tx, core, spots }) => {
      const author = await createUser(tx);
      const spot = await createSpot(tx, author.id, 8000);
      const viewer = await createUser(tx);
      await addNeighborhood(tx, viewer.id, 1);
      await addNeighborhood(tx, viewer.id, 2, await pointAway(tx, 7000));
      const nobody = await createUser(tx);

      expect(await core.canView(viewer, spot)).toBe(true);
      expect(await visibleAmong(spots, viewer, [spot.id])).toEqual([spot.id]);
      expect(await core.canView(nobody, spot)).toBe(false);
      expect(await visibleAmong(spots, nobody, [spot.id])).toEqual([]);
    });
  }, 60_000);

  it('남의 밥자리는 작성자 정지 · 숨김 · 삭제면 안 보인다', async () => {
    await inRollback(async ({ tx, core, spots }) => {
      const viewer = await createUser(tx);
      await addNeighborhood(tx, viewer.id, 1);
      const author = await createUser(tx);
      const suspended = await createUser(tx, 'SUSPENDED');
      const blocked = [
        await createSpot(tx, suspended.id, 100),
        await createSpot(tx, author.id, 100, { isHiddenByAdmin: true }),
        await createSpot(tx, author.id, 100, { deletedAt: new Date() }),
      ];

      for (const spot of blocked) {
        expect(await core.canView(viewer, spot)).toBe(false);
      }
      expect(
        await visibleAmong(
          spots,
          viewer,
          blocked.map((s) => s.id),
        ),
      ).toEqual([]);
    });
  }, 60_000);

  it('내 밥자리: 3km 밖 · 숨김은 지도에 보이고 삭제는 빠진다(최근 등록순)', async () => {
    await inRollback(async ({ tx, core, spots }) => {
      const viewer = await createUser(tx);
      const far = await createSpot(tx, viewer.id, 5000);
      const hidden = await createSpot(tx, viewer.id, 100, { isHiddenByAdmin: true });
      const deleted = await createSpot(tx, viewer.id, 100, { deletedAt: new Date() });

      expect(await core.canView(viewer, deleted)).toBe(true);
      // 같은 트랜잭션이라 created_at이 같아 id 내림차순이 돼요.
      expect(await visibleAmong(spots, viewer, [far.id, hidden.id, deleted.id])).toEqual([
        hidden.id,
        far.id,
      ]);
    });
  }, 60_000);

  it('열린 SOS: 오늘 이후의 OPEN만 hasOpenSos가 true다', async () => {
    await inRollback(async ({ tx, spots }) => {
      const viewer = await createUser(tx);
      const cases = [
        { status: 'OPEN', days: 0, expected: true },
        { status: 'OPEN', days: 1, expected: true },
        { status: 'OPEN', days: -1, expected: false },
        { status: 'ACCEPTED', days: 0, expected: false },
        { status: 'EXPIRED', days: 0, expected: false },
      ] as const;
      const expected = new Map<number, boolean>();

      for (const { status, days, expected: open } of cases) {
        const spot = await createSpot(tx, viewer.id, 100);
        await tx.orm.public.FeedingSos.create({
          spotId: spot.id,
          requesterId: viewer.id,
          targetDate: nowKst().add(days, 'day').format('YYYY-MM-DD'),
          timeSlot: 'MORNING',
          memo: 'itest',
          status,
        });
        expected.set(spot.id, open);
      }
      const none = await createSpot(tx, viewer.id, 100);
      expected.set(none.id, false);

      const { pins } = await spots.findVisibleNear(viewer, BOUNDS);
      const actual = new Map(
        pins.filter((p) => expected.has(p.id)).map((p) => [p.id, p.hasOpenSos]),
      );
      expect(actual).toEqual(expected);
    });
  }, 60_000);

  it('누적 급식 수: +1 · -1을 반영하고 0 아래로 내려가지 않는다', async () => {
    await inRollback(async ({ tx, core }) => {
      const author = await createUser(tx);
      const spot = await createSpot(tx, author.id, 100);
      const count = async () =>
        (await tx.orm.public.FeedingSpot.where({ id: spot.id }).first())?.totalFeedCount;

      await core.changeFeedCount(tx, spot.id, 1);
      await core.changeFeedCount(tx, spot.id, 1);
      expect(await count()).toBe(2);

      await core.changeFeedCount(tx, spot.id, -1);
      expect(await count()).toBe(1);

      await core.changeFeedCount(tx, spot.id, -1);
      await core.changeFeedCount(tx, spot.id, -1);
      expect(await count()).toBe(0);
    });
  }, 60_000);

  it('등록: 2,999m는 저장되고 3,001m는 거절된다 (사진 순서 포함)', async () => {
    await inRollback(async ({ tx, creator }) => {
      const viewer = await createUser(tx);
      await addNeighborhood(tx, viewer.id, 1);
      const imageKeys = [1, 2, 3].map((n) => `private/spot/${viewer.id}/${randomUUID()}-${n}.webp`);
      const alias = '놀이터 뒤';
      const near = await pointAway(tx, 2999);
      const far = await pointAway(tx, 3001);

      const { id } = await creator.create(viewer, { alias, ...near, imageKeys });

      const spot = await tx.orm.public.FeedingSpot.where({ id }).first();
      expect(spot).toMatchObject({
        authorId: viewer.id,
        alias,
        memo: null,
        regionName: '마포구 연남동',
        address: '서울 마포구 연남동 itest',
        totalFeedCount: 0,
      });
      const images = await tx.orm.public.FeedingSpotImage.where({ spotId: id })
        .orderBy((i) => i.sortOrder.asc())
        .all();
      expect(images.map((i) => [i.sortOrder, i.imageUrl])).toEqual(
        imageKeys.map((imageKey, i) => [i + 1, imageKey]),
      );
      await expect(creator.create(viewer, { alias, ...far, imageKeys })).rejects.toMatchObject({
        response: { code: 'SPOT_OUT_OF_RANGE' },
      });
    });
  }, 60_000);

  // 별칭 · 메모 칸이 TEXT여야 통과해요(마이그레이션 20261224T0121_d_text_columns).
  it('등록: 복합 이모지로 채운 별칭 20자 · 메모 200자가 저장된다', async () => {
    await inRollback(async ({ tx, creator }) => {
      const viewer = await createUser(tx);
      await addNeighborhood(tx, viewer.id, 1);
      const alias = '🐈‍⬛'.repeat(20);
      const memo = '🐈‍⬛'.repeat(200);

      const { id } = await creator.create(viewer, {
        alias,
        memo,
        ...HOME,
        imageKeys: [`private/spot/${viewer.id}/${randomUUID()}.webp`],
      });

      const spot = await tx.orm.public.FeedingSpot.where({ id }).first();
      expect(spot).toMatchObject({ alias, memo });
    });
  }, 60_000);

  it('삭제: 상태가 다르면 409, 맞으면 SOS 마감 · 오늘 기록 정리 · 누적 -1', async () => {
    await inRollback(async ({ tx, spots, remover }) => {
      const viewer = await createUser(tx);
      const spot = await createSpot(tx, viewer.id, 100);
      const today = todayKst();
      await tx.orm.public.FeedingSpot.where({ id: spot.id }).updateAndCount({ totalFeedCount: 3 });
      await tx.orm.public.CareLog.create({
        spotId: spot.id,
        careDate: today,
        fedByType: 'OWNER',
        fedByUserId: viewer.id,
      });
      const sos = await tx.orm.public.FeedingSos.create({
        spotId: spot.id,
        requesterId: viewer.id,
        targetDate: today,
        timeSlot: 'ANY',
        memo: 'itest',
        status: 'OPEN',
      });

      await expect(remover.delete(viewer, spot.id, 'NONE')).rejects.toMatchObject({
        response: { code: 'STATE_CHANGED' },
      });
      await remover.delete(viewer, spot.id, 'OPEN');

      const after = await tx.orm.public.FeedingSpot.where({ id: spot.id }).first();
      expect(after?.deletedAt).not.toBeNull();
      expect(after?.totalFeedCount).toBe(2);
      expect(await tx.orm.public.CareLog.where({ spotId: spot.id }).all()).toEqual([]);
      expect(await tx.orm.public.FeedingSos.where({ id: sos.id }).first()).toMatchObject({
        status: 'CLOSED',
        closeReason: 'SPOT_DELETED',
      });
      expect(await visibleAmong(spots, viewer, [spot.id])).toEqual([]);
      await expect(remover.delete(viewer, spot.id, 'NONE')).rejects.toMatchObject({ status: 404 });
    });
  }, 60_000);

  it('탈퇴용 일괄 삭제: 내 것만 모두 삭제한다', async () => {
    await inRollback(async ({ tx, spots }) => {
      const viewer = await createUser(tx);
      const other = await createUser(tx);
      const mine = [await createSpot(tx, viewer.id, 100), await createSpot(tx, viewer.id, 200)];
      const theirs = await createSpot(tx, other.id, 100);

      await spots.softDeleteAllByAuthor(tx, viewer.id);

      const rows = await tx.orm.public.FeedingSpot.where({ authorId: viewer.id }).all();
      expect(
        rows
          .filter((r) => r.deletedAt !== null)
          .map((r) => r.id)
          .sort(),
      ).toEqual(mine.map((s) => s.id).sort());
      const kept = await tx.orm.public.FeedingSpot.where({ id: theirs.id }).first();
      expect(kept?.deletedAt).toBeNull();
    });
  }, 60_000);

  it('수정: 위치 · 사진을 바꾸고, 진행 중 SOS면 위치만 잠긴다', async () => {
    await inRollback(async ({ tx, updater }) => {
      const viewer = await createUser(tx);
      await addNeighborhood(tx, viewer.id, 1);
      const spot = await createSpot(tx, viewer.id, 100);
      const key = (n: number) =>
        `private/spot/${viewer.id}/00000000-0000-0000-0000-00000000000${n}.webp`;
      await tx.orm.public.FeedingSpotImage.create({
        spotId: spot.id,
        imageUrl: key(1),
        sortOrder: 1,
      });
      await tx.orm.public.FeedingSpotImage.create({
        spotId: spot.id,
        imageUrl: key(2),
        sortOrder: 2,
      });
      const moved = await pointAway(tx, 500);

      await updater.update(viewer, spot.id, {
        alias: '옮긴 밥자리',
        memo: '새 메모',
        ...moved,
        imageKeys: [key(3), key(1)],
      });

      const after = await tx.orm.public.FeedingSpot.where({ id: spot.id }).first();
      expect(after).toMatchObject({
        alias: '옮긴 밥자리',
        memo: '새 메모',
        lat: moved.lat,
        lng: moved.lng,
        regionName: '마포구 연남동',
      });
      const images = await tx.orm.public.FeedingSpotImage.where({ spotId: spot.id })
        .orderBy((i) => i.id.asc())
        .all();
      expect(images.map((i) => [i.imageUrl, i.sortOrder, i.deletedAt !== null])).toEqual([
        [key(1), 2, false],
        [key(2), 2, true],
        [key(3), 1, false],
      ]);

      await tx.orm.public.FeedingSos.create({
        spotId: spot.id,
        requesterId: viewer.id,
        targetDate: todayKst(),
        timeSlot: 'ANY',
        memo: 'itest',
        status: 'OPEN',
      });
      const back = await pointAway(tx, 200);
      await expect(
        updater.update(viewer, spot.id, { alias: '잠김', ...back, imageKeys: [key(1)] }),
      ).rejects.toMatchObject({ response: { code: 'SPOT_LOCATION_LOCKED' } });
      await updater.update(viewer, spot.id, { alias: '이름만', imageKeys: [key(1)] });
      expect(await tx.orm.public.FeedingSpot.where({ id: spot.id }).first()).toMatchObject({
        alias: '이름만',
        lat: moved.lat,
      });
    });
  }, 60_000);
});
