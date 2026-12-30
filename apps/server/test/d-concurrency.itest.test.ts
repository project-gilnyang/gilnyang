// 👤 담당: D — SOS · 돌봄 일지 동시성 · 완료 취소(⑳-2) · Cron ② 통합 테스트 (공용 개발 DB, SSM 터널 필요)
// 실행: apps/server에서 RUN_DB_ITEST=1 pnpm exec vitest run test/d-concurrency.itest.test.ts
// RUN_DB_ITEST가 없으면 건너뛰어요(CI에서는 실행하지 않음).
// 테스트 데이터는 provider='itest-d' 사용자에 묶어서 넣고, 시작 · 끝에 그 데이터만 지워요.
// C의 SpotCoreService는 아직 스텁(canView 항상 false)이라 가짜로 대신해요(canView true, changeFeedCount 횟수만 셈).
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

import { ConflictException } from '@nestjs/common';
import { ERROR_CODE, todayKst, nowKst } from '@gilnyang/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { CareLogsRepository } from '../src/care-logs/care-logs.repository.js';
import { CareLogService } from '../src/care-logs/care-logs.service.js';
import type { RequestUser } from '../src/common/decorators/req-user.decorator.js';
import type { Tx } from '../src/common/transaction/transaction.types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { FeedingSosRepository } from '../src/feeding-sos/feeding-sos.repository.js';
import { SosService } from '../src/feeding-sos/feeding-sos.service.js';
import type { SpotCoreService } from '../src/feeding-spots/spot-core.service.js';
import type { ImageUrlService } from '../src/uploads/image-url.service.js';
import type { NeighborhoodService } from '../src/neighborhoods/neighborhoods.service.js';
import { NotificationsRepository } from '../src/notifications/notifications.repository.js';
import { NotificationService } from '../src/notifications/notifications.service.js';

const RUN = process.env.RUN_DB_ITEST === '1';
const PROVIDER = 'itest-d';
const MEMO = '사료는 문 옆 통에 있어요.';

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

describe.runIf(RUN)('D SOS · 돌봄 일지 동시성 · Cron ② (공용 개발 DB)', () => {
  let prisma: PrismaService;
  let sosRepository: FeedingSosRepository;
  let sos: SosService;
  let careLogs: CareLogService;
  const spotCore = {
    canView: vi.fn().mockResolvedValue(true),
    changeFeedCount: vi.fn().mockResolvedValue(undefined),
  };
  const runId = randomUUID().slice(0, 8);
  let userSeq = 0;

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
      await db.CareMemo.where((c) => c.spotId.in(spotIds)).deleteAndCount();
      await db.FeedingSpot.where((s) => s.id.in(spotIds)).deleteAndCount();
    }
    await db.User.where({ provider: PROVIDER }).deleteAndCount();
  }

  async function createUser(): Promise<RequestUser> {
    userSeq += 1;
    const user = await prisma.db.orm.public.User.create({
      provider: PROVIDER,
      socialId: `${runId}-${userSeq}`,
      nickname: `id${runId.slice(0, 4)}${userSeq}`.slice(0, 10),
      role: 'GUARDIAN_BUTLER',
    });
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

  /** 요청자 · 밥자리 · 오늘 ANY OPEN SOS를 만들어요. */
  async function createOpenSos() {
    const requester = await createUser();
    const spot = await createSpot(requester.id);
    const detail = await sos.create(requester.id, spot.id, {
      targetDate: todayKst(),
      timeSlot: 'ANY',
      memo: MEMO,
    });
    return { requester, spot, sosId: detail.id };
  }

  async function notificationsOf(userId: number, type: string) {
    return prisma.db.orm.public.Notification.where({ userId, type }).all();
  }

  beforeAll(async () => {
    prisma = new PrismaService({ get: () => readDatabaseUrl() } as never);
    sosRepository = new FeedingSosRepository(prisma);
    const notifications = new NotificationService(new NotificationsRepository(prisma), {
      sendToUser: async () => undefined, // 이 시험은 알림함 저장만 봐요(웹 푸시는 보내지 않아요).
    } as never);
    sos = new SosService(
      sosRepository,
      notifications,
      prisma,
      spotCore as unknown as SpotCoreService,
      { findGuardianIdsWithin: async () => [] } as unknown as NeighborhoodService,
      { sign: async (key: string) => key } as unknown as ImageUrlService,
    );
    careLogs = new CareLogService(
      new CareLogsRepository(),
      prisma,
      spotCore as unknown as SpotCoreService,
      { sign: async (key: string) => key } as unknown as ImageUrlService,
    );
    await cleanup();
  }, 60_000);

  afterAll(async () => {
    await cleanup();
    const left = await prisma.db.orm.public.User.where({ provider: PROVIDER }).all();
    console.log(`[정리] 남은 itest-d 사용자: ${left.length}명`);
    await prisma.db.close();
  }, 60_000);

  beforeEach(() => {
    spotCore.changeFeedCount.mockClear();
  });

  it('수락: 이웃 5명이 동시에 눌러도 1명만 성공하고 나머지는 409 ALREADY_ACCEPTED', async () => {
    const { requester, sosId } = await createOpenSos();
    const neighbors = await Promise.all(Array.from({ length: 5 }, () => createUser()));

    const results = await Promise.allSettled(neighbors.map((n) => sos.accept(n, sosId)));

    const ok = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(4);
    for (const f of failed) {
      expect(f.reason).toBeInstanceOf(ConflictException);
      expect((f.reason as ConflictException).getResponse()).toMatchObject({
        code: ERROR_CODE.ALREADY_ACCEPTED,
        sos: { id: sosId, status: 'ACCEPTED' },
      });
    }

    const winner = neighbors[results.findIndex((r) => r.status === 'fulfilled')]!;
    const row = await prisma.db.orm.public.FeedingSos.where({ id: sosId }).first();
    expect(row?.status).toBe('ACCEPTED');
    expect(row?.acceptedByUserId).toBe(winner.id);
    expect(await notificationsOf(requester.id, 'SOS_ACCEPTED')).toHaveLength(1);
  }, 60_000);

  it('완료: 같은 수락자가 5번 동시에 눌러도 급식 기록 1행 · 누적 +1 한 번 · 알림 1개', async () => {
    const { requester, spot, sosId } = await createOpenSos();
    const acceptor = await createUser();
    await sos.accept(acceptor, sosId);

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => sos.complete(acceptor.id, sosId)),
    );

    expect(results.every((r) => r.status === 'fulfilled')).toBe(true);
    const logs = await prisma.db.orm.public.CareLog.where({ spotId: spot.id }).all();
    expect(logs).toHaveLength(1);
    expect(logs[0]?.fedByType).toBe('SOS_NEIGHBOR');
    expect(logs[0]?.fedByUserId).toBe(acceptor.id);
    expect(spotCore.changeFeedCount).toHaveBeenCalledTimes(1);
    expect(spotCore.changeFeedCount).toHaveBeenCalledWith(expect.anything(), spot.id, 1);
    expect(await notificationsOf(requester.id, 'SOS_COMPLETED')).toHaveLength(1);
  }, 60_000);

  it('작성자 급식 기록과 이웃 SOS 완료가 동시에 와도 그날 기록은 1행 · 누적 +1 한 번', async () => {
    const { requester, spot, sosId } = await createOpenSos();
    const acceptor = await createUser();
    await sos.accept(acceptor, sosId);

    const [ownerResult, completeResult] = await Promise.allSettled([
      careLogs.createLog(requester.id, spot.id, { targetDate: todayKst() }),
      sos.complete(acceptor.id, sosId),
    ]);

    expect(ownerResult.status).toBe('fulfilled');
    expect(completeResult.status).toBe('fulfilled');
    const logs = await prisma.db.orm.public.CareLog.where({ spotId: spot.id }).all();
    expect(logs).toHaveLength(1);
    expect(spotCore.changeFeedCount).toHaveBeenCalledTimes(1);
    const row = await prisma.db.orm.public.FeedingSos.where({ id: sosId }).first();
    expect(row?.status).toBe('COMPLETED');
    console.log(`[3] 먼저 들어간 기록: ${logs[0]?.fedByType}`);
  }, 60_000);

  it('작성: 같은 밥자리에 5번 동시에 눌러도 1개만 생기고 나머지는 409 SOS_ALREADY_ACTIVE', async () => {
    const requester = await createUser();
    const spot = await createSpot(requester.id);
    const input = { targetDate: todayKst(), timeSlot: 'ANY' as const, memo: MEMO };

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => sos.create(requester.id, spot.id, input)),
    );

    const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(failed).toHaveLength(4);
    for (const f of failed) {
      expect((f.reason as ConflictException).getResponse()).toMatchObject({
        code: ERROR_CODE.SOS_ALREADY_ACTIVE,
      });
    }
    const rows = await prisma.db.orm.public.FeedingSos.where({ spotId: spot.id }).all();
    expect(rows).toHaveLength(1);
  }, 60_000);

  /** 요청자 · 밥자리 · 수락자를 만들고 오늘 SOS를 완료까지 진행해요. */
  async function createCompletedSos() {
    const opened = await createOpenSos();
    const acceptor = await createUser();
    await sos.accept(acceptor, opened.sosId);
    await sos.complete(acceptor.id, opened.sosId);
    spotCore.changeFeedCount.mockClear(); // 완료 때의 +1은 세지 않고 이후만 봐요
    return { ...opened, acceptor };
  }

  it('완료 취소(새 SOS 없음): ACCEPTED로 돌아가고 이웃 기록 삭제 · 누적 -1 · 정정 알림 1개', async () => {
    const { requester, spot, sosId, acceptor } = await createCompletedSos();

    const detail = await sos.cancelComplete(acceptor.id, sosId);

    expect(detail.status).toBe('ACCEPTED');
    const logs = await prisma.db.orm.public.CareLog.where({ spotId: spot.id }).all();
    expect(logs).toHaveLength(0);
    expect(spotCore.changeFeedCount).toHaveBeenCalledTimes(1);
    expect(spotCore.changeFeedCount).toHaveBeenCalledWith(expect.anything(), spot.id, -1);
    expect(await notificationsOf(requester.id, 'SOS_CORRECTED')).toHaveLength(1);
  }, 60_000);

  it('완료 → 새 SOS → 완료 취소: 409 NEW_SOS_EXISTS, 완료 SOS · 이웃 기록 · 누적 수는 그대로 (⑳-2)', async () => {
    const { requester, spot, sosId, acceptor } = await createCompletedSos();
    const newSos = await sos.create(requester.id, spot.id, {
      targetDate: todayKst(),
      timeSlot: 'ANY',
      memo: MEMO,
    });

    const result = await sos.cancelComplete(acceptor.id, sosId).catch((e: unknown) => e);

    expect(result).toBeInstanceOf(ConflictException);
    expect((result as ConflictException).getResponse()).toMatchObject({
      code: ERROR_CODE.NEW_SOS_EXISTS,
    });
    const statusOf = async (id: number) =>
      (await prisma.db.orm.public.FeedingSos.where({ id }).first())?.status;
    expect(await statusOf(sosId)).toBe('COMPLETED');
    expect(await statusOf(newSos.id)).toBe('OPEN');
    const logs = await prisma.db.orm.public.CareLog.where({ spotId: spot.id }).all();
    expect(logs).toHaveLength(1);
    expect(logs[0]?.fedByType).toBe('SOS_NEIGHBOR');
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
    expect(await notificationsOf(requester.id, 'SOS_CORRECTED')).toHaveLength(0);
  }, 60_000);

  it('완료 취소와 새 SOS 작성이 동시에 와도 활성 SOS는 1개뿐 (한쪽만 성공)', async () => {
    const { requester, spot, sosId, acceptor } = await createCompletedSos();

    const [cancelResult, createResult] = await Promise.allSettled([
      sos.cancelComplete(acceptor.id, sosId),
      sos.create(requester.id, spot.id, { targetDate: todayKst(), timeSlot: 'ANY', memo: MEMO }),
    ]);

    // 둘 중 정확히 하나만 성공해요. 먼저 잠금을 잡은 쪽이 이겨요.
    const okCount = [cancelResult, createResult].filter((r) => r.status === 'fulfilled').length;
    expect(okCount).toBe(1);
    const active = await prisma.db.orm.public.FeedingSos.where({ spotId: spot.id })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .all();
    expect(active).toHaveLength(1);

    if (cancelResult.status === 'fulfilled') {
      // 완료 취소가 먼저: 옛 SOS가 ACCEPTED(활성)라 새 작성은 409 SOS_ALREADY_ACTIVE
      expect(active[0]?.id).toBe(sosId);
      expect(
        ((createResult as PromiseRejectedResult).reason as ConflictException).getResponse(),
      ).toMatchObject({ code: ERROR_CODE.SOS_ALREADY_ACTIVE });
      expect(spotCore.changeFeedCount).toHaveBeenCalledWith(expect.anything(), spot.id, -1);
    } else {
      // 새 작성이 먼저: 완료 취소는 409 NEW_SOS_EXISTS, 이웃 기록 · 누적 수 그대로
      expect(active[0]?.id).not.toBe(sosId);
      expect((cancelResult.reason as ConflictException).getResponse()).toMatchObject({
        code: ERROR_CODE.NEW_SOS_EXISTS,
      });
      expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
    }
    console.log(
      `[완료 취소 vs 새 SOS] 이긴 쪽: ${cancelResult.status === 'fulfilled' ? '완료 취소' : '새 SOS'}`,
    );
  }, 60_000);

  it('Cron ② 만료 UPDATE: 어제 OPEN만 EXPIRED, 어제 COMPLETED · 오늘 OPEN은 그대로 (롤백)', async () => {
    const requester = await createUser();
    const spotA = await createSpot(requester.id);
    const spotB = await createSpot(requester.id);
    const today = todayKst();
    const yesterday = nowKst().subtract(1, 'day').format('YYYY-MM-DD');
    const checked: string[] = [];

    await expect(
      prisma.db.transaction(async (tx: Tx) => {
        const base = { requesterId: requester.id, timeSlot: 'ANY' as const, memo: MEMO };
        const pastOpen = await tx.orm.public.FeedingSos.create({
          ...base,
          spotId: spotA.id,
          targetDate: yesterday,
        });
        const pastDone = await tx.orm.public.FeedingSos.create({
          ...base,
          spotId: spotA.id,
          targetDate: yesterday,
          status: 'COMPLETED',
        });
        const todayOpen = await tx.orm.public.FeedingSos.create({
          ...base,
          spotId: spotB.id,
          targetDate: today,
        });

        const expired = await sosRepository.expireOverdue(tx, today);
        const expiredIds = expired.map((s) => s.id);
        expect(expiredIds).toContain(pastOpen.id);
        expect(expiredIds).not.toContain(pastDone.id);
        expect(expiredIds).not.toContain(todayOpen.id);
        expect(expired.find((s) => s.id === pastOpen.id)).toEqual({
          id: pastOpen.id,
          spotId: spotA.id,
          requesterId: requester.id,
        });

        const statusOf = async (id: number) =>
          (await tx.orm.public.FeedingSos.where({ id }).first())?.status;
        expect(await statusOf(pastOpen.id)).toBe('EXPIRED');
        expect(await statusOf(pastDone.id)).toBe('COMPLETED');
        expect(await statusOf(todayOpen.id)).toBe('OPEN');
        checked.push('ok');
        console.log(`[Cron ②] 이번 UPDATE가 바꾼 행(롤백 예정): ${expired.length}개`);

        throw new Rollback('확인 끝, 되돌려요');
      }),
    ).rejects.toBeInstanceOf(Rollback);

    expect(checked).toEqual(['ok']);
    const left = await prisma.db.orm.public.FeedingSos.where((s) =>
      s.spotId.in([spotA.id, spotB.id]),
    ).all();
    expect(left).toHaveLength(0); // 롤백돼서 테스트 SOS가 하나도 남지 않아요
  }, 60_000);
});
