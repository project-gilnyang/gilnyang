// 👤 담당: D — 운영자 정지(A3)와 SOS 작성 · 수락 · 완료 취소가 겹칠 때 DB 통합 테스트
// ⚠️ 공용 개발 DB · 운영 DB에서는 실행하지 않아요. 로컬 임시 DB에서만 실행해요.
//
// 무엇을 확인하나(2026-12-28, #200 검토에서 찾은 경합):
// - 가드는 트랜잭션 전에 상태를 봐요. 그 사이 정지가 커밋되면 정지된 사람의 SOS가 남을 수 있었어요.
// - 이제 세 동작은 트랜잭션 맨 처음 users 행을 FOR SHARE로 잠그고 상태를 다시 봐요.
//   · 정지가 먼저(커밋 전) → 기다렸다가 403 USER_SUSPENDED, 아무것도 바뀌지 않아요
//   · SOS 동작이 먼저 → 정지가 기다렸다가, 그 뒤 마감 · 다시 열기가 이번 SOS까지 정리해요
// - 잠금을 빼면(수정 전 동작) 정지된 수락자가 남는다는 것도 함께 보여요.
// 정지 트랜잭션은 A3 AdminUsersService.suspend와 같은 순서로 부르고(users.suspend → closeActiveByRequester
// → reopenByAcceptor), 커밋 직전에 멈춰 둬요.
//
// 실행 방법(apps/server, 로컬 PostgreSQL 예: Postgres.app — PostGIS 필요):
//   1) createdb -h localhost gilnyang_d_$(date +%s)_itest
//   2) pnpm exec prisma db migrate --db <url> --no-advance-ref
//   3) RUN_D_LOCAL_ITEST=1 ITEST_DATABASE_URL=postgresql://<사용자>@localhost:5432/<이름>_itest \
//        pnpm exec vitest run test/d-sos-suspend-race.itest.test.ts
//   4) dropdb -h localhost <이름>_itest
//
// 안전장치(d-guardian-concurrency.itest.test.ts와 같아요. 하나라도 어기면 쓰기 전에 중단):
// - 플래그는 D 로컬 전용 RUN_D_LOCAL_ITEST예요. RUN_DB_ITEST(공용 DB용)로는 실행되지 않아요.
// - .env.development를 읽지 않고 ITEST_DATABASE_URL만 받아요. 호스트는 localhost · 127.0.0.1만.
// - SSM 포트포워딩한 공용 DB도 localhost로 보이므로 current_database()가 `_itest`로 끝나는지 다시 확인해요.
// - 테스트 데이터는 provider='itest-d-sos-race' 사용자에 묶고, 시작 · 끝에 그것만 지워요.
import { randomUUID } from 'node:crypto';

import { ForbiddenException } from '@nestjs/common';
import { ERROR_CODE, todayKst } from '@gilnyang/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { RequestUser } from '../src/common/decorators/req-user.decorator.js';
import type { Tx } from '../src/common/transaction/transaction.types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { FeedingSosRepository } from '../src/feeding-sos/feeding-sos.repository.js';
import { SosService } from '../src/feeding-sos/feeding-sos.service.js';
import type { SpotCoreService } from '../src/feeding-spots/spot-core.service.js';
import type { NeighborhoodService } from '../src/neighborhoods/neighborhoods.service.js';
import { NotificationsRepository } from '../src/notifications/notifications.repository.js';
import { NotificationService } from '../src/notifications/notifications.service.js';
import type { ImageUrlService } from '../src/uploads/image-url.service.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersService } from '../src/users/users.service.js';

const RUN = process.env.RUN_D_LOCAL_ITEST === '1';
const DB_NAME_SUFFIX = '_itest';
const PROVIDER = 'itest-d-sos-race';
const MEMO = '사료는 문 옆 통에 있어요.';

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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 열고 닫을 수 있는 문 — 트랜잭션을 잠금을 쥔 채로 멈춰 두는 데 써요 */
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

/** users 행을 잠근 직후 문이 열릴 때까지 멈추는 리포지토리 (SOS 동작이 먼저 잠근 상황) */
class PausingRepository extends FeedingSosRepository {
  hold: ReturnType<typeof gate> | null = null;
  locked = gate();

  override async lockUserStatus(tx: Tx, userId: number): Promise<string | null> {
    const status = await super.lockUserStatus(tx, userId);
    if (this.hold) {
      this.locked.open();
      await this.hold.opened;
    }
    return status;
  }
}

/** 수정 전 동작: 잠그지 않고 늘 ACTIVE라고 답해요 (경합이 실제로 있었는지 보여 주는 용도) */
class NoLockRepository extends FeedingSosRepository {
  override async lockUserStatus(): Promise<string | null> {
    return 'ACTIVE';
  }
}

describe.runIf(RUN)('D SOS × 운영자 정지 경합 (로컬 임시 DB)', () => {
  let prisma: PrismaService;
  let usersService: UsersService;
  const runId = randomUUID().slice(0, 8);
  let seq = 0;

  const spotCore = {
    canView: async () => true,
    changeFeedCount: async () => undefined,
  } as unknown as SpotCoreService;

  function buildSos(repository: FeedingSosRepository) {
    return new SosService(
      repository,
      new NotificationService(new NotificationsRepository(prisma), {
        sendToUser: async () => undefined, // 이 시험은 알림함 저장만 봐요(웹 푸시는 보내지 않아요).
      } as never),
      prisma,
      spotCore,
      { findGuardianIdsWithin: async () => [] } as unknown as NeighborhoodService,
      { sign: async (key: string) => key } as unknown as ImageUrlService,
    );
  }

  async function cleanup() {
    const db = prisma.db.orm.public;
    const users = await db.User.where({ provider: PROVIDER }).select('id').all();
    const ids = users.map((u) => u.id);
    if (ids.length === 0) return;
    const spots = await db.FeedingSpot.where((s) => s.authorId.in(ids))
      .select('id')
      .all();
    const spotIds = spots.map((s) => s.id);
    await db.Notification.where((n) => n.userId.in(ids)).deleteAndCount();
    if (spotIds.length > 0) {
      await db.FeedingSos.where((s) => s.spotId.in(spotIds)).deleteAndCount();
      await db.CareLog.where((c) => c.spotId.in(spotIds)).deleteAndCount();
      await db.FeedingSpot.where((s) => s.id.in(spotIds)).deleteAndCount();
    }
    await db.User.where({ provider: PROVIDER }).deleteAndCount();
  }

  async function createUser(): Promise<RequestUser> {
    seq += 1;
    const user = await prisma.db.orm.public.User.create({
      provider: PROVIDER,
      socialId: `${runId}-${seq}`,
      nickname: `sr${runId.slice(0, 4)}${seq}`.slice(0, 10),
      role: 'GUARDIAN_BUTLER',
      status: 'ACTIVE',
    });
    // 가드가 트랜잭션 전에 본 모습: 아직 활동 중
    return { id: user.id, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
  }

  async function createSpot(authorId: number) {
    return prisma.db.orm.public.FeedingSpot.create({
      authorId,
      alias: `itest ${runId}`,
      lat: 37.5635,
      lng: 126.9235,
      regionName: '마포구 연남동',
      address: '서울 마포구 연남동 itest',
    });
  }

  async function createSos(
    spotId: number,
    requesterId: number,
    over: { status?: 'OPEN' | 'COMPLETED'; acceptedByUserId?: number } = {},
  ) {
    const now = new Date();
    const completed = over.status === 'COMPLETED';
    return prisma.db.orm.public.FeedingSos.create({
      spotId,
      requesterId,
      targetDate: todayKst(),
      timeSlot: 'ANY',
      memo: MEMO,
      status: over.status ?? 'OPEN',
      ...(over.acceptedByUserId
        ? { acceptedByUserId: over.acceptedByUserId, acceptedAt: now }
        : {}),
      ...(completed ? { completedAt: now } : {}),
    });
  }

  /** A3 정지와 같은 순서로 정지하고, 커밋 직전에 문이 열릴 때까지 멈춰요. */
  function suspendHolding(sos: SosService, userId: number, hold: ReturnType<typeof gate>) {
    const reached = gate();
    const promise = prisma.db.transaction(async (tx) => {
      await usersService.suspend(tx, userId);
      await sos.closeActiveByRequester(tx, userId, 'ADMIN_ACTION');
      await sos.reopenByAcceptor(tx, userId);
      reached.open();
      await hold.opened;
    });
    return { promise, reached: reached.opened };
  }

  async function readSos(sosId: number) {
    return prisma.db.orm.public.FeedingSos.first({ id: sosId });
  }

  async function sosOfSpot(spotId: number) {
    return prisma.db.orm.public.FeedingSos.where({ spotId }).all();
  }

  async function expectSuspended(promise: Promise<unknown>) {
    const error = await promise.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ForbiddenException);
    expect((error as ForbiddenException).getResponse()).toEqual({
      code: ERROR_CODE.USER_SUSPENDED,
    });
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
    await cleanup();
  }, 60_000);

  afterAll(async () => {
    if (!usersService) return;
    await cleanup();
    const left = await prisma.db.orm.public.User.where({ provider: PROVIDER }).all();
    console.log(`[정리] 남은 ${PROVIDER} 사용자: ${left.length}명`);
    await prisma.db.close();
  }, 60_000);

  // ── 정지가 먼저 잠금 ───────────────────────────────────────────

  it('수락: 정지가 커밋 전이면 기다렸다가 403, SOS는 OPEN 그대로', async () => {
    const sos = buildSos(new FeedingSosRepository(prisma));
    const requester = await createUser();
    const acceptor = await createUser();
    const spot = await createSpot(requester.id);
    const target = await createSos(spot.id, requester.id);

    const hold = gate();
    const suspension = suspendHolding(sos, acceptor.id, hold);
    await suspension.reached;

    const accept = sos.accept(acceptor, target.id);
    await sleep(500);
    expect(await isPending(accept)).toBe(true);

    hold.open();
    await suspension.promise;
    await expectSuspended(accept);

    expect(await readSos(target.id)).toMatchObject({ status: 'OPEN', acceptedByUserId: null });
  }, 30_000);

  it('작성: 정지가 커밋 전이면 기다렸다가 403, SOS가 생기지 않아요', async () => {
    const sos = buildSos(new FeedingSosRepository(prisma));
    const requester = await createUser();
    const spot = await createSpot(requester.id);

    const hold = gate();
    const suspension = suspendHolding(sos, requester.id, hold);
    await suspension.reached;

    const create = sos.create(requester.id, spot.id, {
      targetDate: todayKst(),
      timeSlot: 'ANY',
      memo: MEMO,
    });
    await sleep(500);
    expect(await isPending(create)).toBe(true);

    hold.open();
    await suspension.promise;
    await expectSuspended(create);

    expect(await sosOfSpot(spot.id)).toHaveLength(0);
  }, 30_000);

  it('완료 취소: 정지가 커밋 전이면 기다렸다가 403, COMPLETED 그대로', async () => {
    const sos = buildSos(new FeedingSosRepository(prisma));
    const requester = await createUser();
    const acceptor = await createUser();
    const spot = await createSpot(requester.id);
    const target = await createSos(spot.id, requester.id, {
      status: 'COMPLETED',
      acceptedByUserId: acceptor.id,
    });

    const hold = gate();
    const suspension = suspendHolding(sos, acceptor.id, hold);
    await suspension.reached;

    const cancel = sos.cancelComplete(acceptor.id, target.id);
    await sleep(500);
    expect(await isPending(cancel)).toBe(true);

    hold.open();
    await suspension.promise;
    await expectSuspended(cancel);

    expect(await readSos(target.id)).toMatchObject({
      status: 'COMPLETED',
      acceptedByUserId: acceptor.id,
    });
  }, 30_000);

  // ── SOS 동작이 먼저 잠금 ───────────────────────────────────────

  it('수락이 먼저: 정지가 기다렸다가, 커밋된 수락을 다시 OPEN으로 돌려요', async () => {
    const repository = new PausingRepository(prisma);
    const sos = buildSos(repository);
    const requester = await createUser();
    const acceptor = await createUser();
    const spot = await createSpot(requester.id);
    const target = await createSos(spot.id, requester.id);

    repository.hold = gate();
    repository.locked = gate();
    const accept = sos.accept(acceptor, target.id);
    await repository.locked.opened;

    const suspend = prisma.db.transaction(async (tx) => {
      await usersService.suspend(tx, acceptor.id);
      await sos.closeActiveByRequester(tx, acceptor.id, 'ADMIN_ACTION');
      await sos.reopenByAcceptor(tx, acceptor.id);
    });
    await sleep(500);
    expect(await isPending(suspend)).toBe(true);

    repository.hold.open();
    repository.hold = null;
    await expect(accept).resolves.toMatchObject({ status: 'ACCEPTED' });
    await suspend;

    expect(await readSos(target.id)).toMatchObject({ status: 'OPEN', acceptedByUserId: null });
  }, 30_000);

  it('작성이 먼저: 정지가 기다렸다가, 커밋된 새 SOS를 마감해요', async () => {
    const repository = new PausingRepository(prisma);
    const sos = buildSos(repository);
    const requester = await createUser();
    const spot = await createSpot(requester.id);

    repository.hold = gate();
    repository.locked = gate();
    const create = sos.create(requester.id, spot.id, {
      targetDate: todayKst(),
      timeSlot: 'ANY',
      memo: MEMO,
    });
    await repository.locked.opened;

    const suspend = prisma.db.transaction(async (tx) => {
      await usersService.suspend(tx, requester.id);
      await sos.closeActiveByRequester(tx, requester.id, 'ADMIN_ACTION');
      await sos.reopenByAcceptor(tx, requester.id);
    });
    await sleep(500);
    expect(await isPending(suspend)).toBe(true);

    repository.hold.open();
    repository.hold = null;
    const created = await create;
    await suspend;

    expect(await readSos(created.id)).toMatchObject({
      status: 'CLOSED',
      closeReason: 'ADMIN_ACTION',
    });
  }, 30_000);

  // ── 수정 전 동작 (잠금 없음) ───────────────────────────────────

  it('잠금이 없으면(수정 전) 정지가 커밋된 뒤의 수락이 성공해 정지된 수락자가 남아요', async () => {
    const sos = buildSos(new NoLockRepository(prisma));
    const requester = await createUser();
    const acceptor = await createUser();
    const spot = await createSpot(requester.id);
    const target = await createSos(spot.id, requester.id);

    // 가드는 이미 통과했고(ACTIVE로 봄), 그 사이 정지가 커밋돼요.
    await prisma.db.transaction(async (tx) => {
      await usersService.suspend(tx, acceptor.id);
      await sos.closeActiveByRequester(tx, acceptor.id, 'ADMIN_ACTION');
      await sos.reopenByAcceptor(tx, acceptor.id);
    });
    await sos.accept(acceptor, target.id);

    const user = await prisma.db.orm.public.User.first({ id: acceptor.id });
    expect(user?.status).toBe('SUSPENDED');
    expect(await readSos(target.id)).toMatchObject({
      status: 'ACCEPTED',
      acceptedByUserId: acceptor.id,
    });
  }, 30_000);
});
