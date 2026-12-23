// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SosService 단위 테스트
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.service.test.ts
// 🔨 상태: closeActiveBySpot · closeActiveByRequester · reopenByAcceptor · getSpotSosView 단위 테스트 (2026-12-17) · 알림 예약 테스트(2026-12-20) · Cron ② expireOverdue 테스트(2026-12-21) · Cron ① notifyTimePassed 테스트(2026-12-23) — 정책 04 · 01 §6.5 기준.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요. 리포지토리는 가짜(vi.fn)로 바꿔 끼워요.
// 알림은 afterCommit을 가짜로 바꿔, 누구에게 어떤 알림이 예약되는지 확인해요.

import { NotFoundException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { NotificationService } from '../notifications/notifications.service.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { SpotCoreService } from '../feeding-spots/spot-core.service.js';
import type { ImageUrlService } from '../uploads/image-url.service.js';
import type { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import type { ClosedSos, FeedingSosRepository, ReopenedSos } from './feeding-sos.repository.js';
import { SosService } from './feeding-sos.service.js';
import type { SosForView, SpotForSosView } from './spot-sos-view.js';

// afterCommit은 진짜 트랜잭션의 tx가 아니면 오류를 던져요. 테스트에서는 예약된 일을 모아 두고,
// 테스트가 runScheduled()로 직접 실행해요(= 커밋된 셈). 실행 전에는 알림이 저장되지 않아야 해요.
const { scheduled } = vi.hoisted(() => ({
  scheduled: [] as { tx: unknown; fn: () => unknown }[],
}));
vi.mock('../common/transaction/after-commit.js', () => ({
  afterCommit: (tx: unknown, fn: () => unknown) => {
    scheduled.push({ tx, fn });
  },
}));

/** 예약된 알림을 커밋 후처럼 실행해요. */
async function runScheduled() {
  for (const job of scheduled) await job.fn();
}

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<SosService['closeActiveBySpot']>[0];
const tx = {} as Tx;
const SPOT_ID = 12;
const OTHER_SPOT_ID = 34;
const USER_ID = 7;

/** 가짜 DB의 밥자리 별칭. SOS id(1·2·…)와 밥자리 id(12·34)를 일부러 다르게 둬요. */
const ALIASES: Record<number, string> = {
  [SPOT_ID]: '연남동 골목 밥자리',
  [OTHER_SPOT_ID]: '합정동 놀이터 밥자리',
};

/** 알림 저장(notify)을 기록만 하는 가짜 알림 서비스 */
function fakeNotificationService() {
  return { notify: vi.fn().mockResolvedValue(undefined) };
}

/** 마감·다시 열기 결과를 정해 둔 가짜 리포지토리와, 그걸 넣은 서비스를 만들어요. */
function setup(closed: ClosedSos[] = [], reopened: ReopenedSos[] = []) {
  const repository = {
    closeActiveBySpot: vi.fn().mockResolvedValue(closed),
    closeActiveByRequester: vi.fn().mockResolvedValue(closed),
    reopenByAcceptor: vi.fn().mockResolvedValue(reopened),
    findSpotAliases: vi.fn((_tx: unknown, spotIds: number[]) =>
      Promise.resolve(
        spotIds.filter((id) => id in ALIASES).map((id) => ({ id, alias: ALIASES[id] })),
      ),
    ),
  };
  const notificationService = fakeNotificationService();
  const service = new SosService(
    repository as unknown as FeedingSosRepository,
    notificationService as unknown as NotificationService,
    {} as PrismaService, // 공유 함수는 넘겨받은 tx만 써요
    {} as SpotCoreService,
    {} as NeighborhoodService,
    {} as ImageUrlService, // 상세(toDetail)를 부르지 않는 공유 함수 테스트
  );
  return { service, repository, notificationService };
}

beforeEach(() => {
  scheduled.length = 0;
});

/** 다음 타이머 차례에 답하는 느린 별칭 읽기. 부르는 쪽이 await하지 않으면 그 전에 함수가 끝나요. */
function slowAliases(_tx: unknown, spotIds: number[]) {
  return new Promise<{ id: number; alias: string }[]>((resolve) => {
    setTimeout(() => {
      resolve(spotIds.filter((id) => id in ALIASES).map((id) => ({ id, alias: ALIASES[id] })));
    }, 0);
  });
}

/** SOS_CLOSED 알림 한 건의 모양 (정책 01 §6.5) */
function closedNotice(userId: number, sosId: number, targetName: string) {
  return {
    userId,
    type: 'SOS_CLOSED',
    title: '🍚 급식 SOS가 마감됐어요',
    targetName,
    targetType: 'SOS',
    targetId: sosId,
  };
}

/** SOS_REOPENED 알림 한 건의 모양 (정책 01 §6.5) */
function reopenedNotice(userId: number, sosId: number, targetName: string) {
  return {
    userId,
    type: 'SOS_REOPENED',
    title: '🚨 급식 SOS가 다시 열렸어요',
    targetName,
    targetType: 'SOS',
    targetId: sosId,
  };
}

describe('SosService.closeActiveBySpot', () => {
  it('같은 tx·밥자리·마감 이유로 리포지토리에 마감을 맡겨요', async () => {
    const { service, repository } = setup();

    await service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED');

    expect(repository.closeActiveBySpot).toHaveBeenCalledTimes(1);
    expect(repository.closeActiveBySpot).toHaveBeenCalledWith(tx, SPOT_ID, 'SPOT_DELETED');
    expect(repository.closeActiveByRequester).not.toHaveBeenCalled();
  });

  it('마감할 SOS가 없어도 오류 없이 끝나요', async () => {
    const { service } = setup([]);

    await expect(service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED')).resolves.toBeUndefined();
  });

  it('수락자가 있는 SOS와 없는 SOS가 섞여 있어도 오류 없이 끝나요', async () => {
    const { service } = setup([
      { id: 1, spotId: SPOT_ID, acceptedByUserId: null },
      { id: 2, spotId: SPOT_ID, acceptedByUserId: 99 },
    ]);

    await expect(service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED')).resolves.toBeUndefined();
  });

  // ── 알림 ──
  it('수락자가 있는 SOS만 수락자에게 SOS_CLOSED를 예약하고, 별칭은 밥자리 id로 찾아요', async () => {
    const { service, repository, notificationService } = setup([
      { id: 1, spotId: SPOT_ID, acceptedByUserId: null },
      { id: 2, spotId: SPOT_ID, acceptedByUserId: 99 },
    ]);

    await service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED');

    expect(repository.findSpotAliases).toHaveBeenCalledWith(tx, [SPOT_ID, SPOT_ID]);
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0]?.tx).toBe(tx);
    // 커밋 전에는 저장하지 않아요
    expect(notificationService.notify).not.toHaveBeenCalled();

    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledTimes(1);
    expect(notificationService.notify).toHaveBeenCalledWith(
      closedNotice(99, 2, '연남동 골목 밥자리'),
    );
  });

  it('별칭 읽기가 늦게 끝나도, 함수가 끝나기 전에 알림 예약까지 마쳐요 (await 빠짐 방지)', async () => {
    const { service, repository } = setup([{ id: 2, spotId: SPOT_ID, acceptedByUserId: 99 }]);
    // DB가 조금 늦게 답하는 상황: 부르는 쪽이 기다리지 않으면 트랜잭션이 먼저 끝나 알림이 사라져요.
    repository.findSpotAliases.mockImplementation(slowAliases);

    await service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED');
    expect(scheduled).toHaveLength(1);

    scheduled.length = 0;
    await service.closeActiveByRequester(tx, USER_ID, 'ADMIN_ACTION');
    expect(scheduled).toHaveLength(1);
  });

  it('마감된 SOS가 없으면 별칭을 읽지 않고 알림도 예약하지 않아요', async () => {
    const { service, repository } = setup([]);

    await service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED');

    expect(repository.findSpotAliases).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(0);
  });

  it('별칭을 못 찾으면 targetName은 빈 문자열이에요', async () => {
    const { service, notificationService } = setup([{ id: 3, spotId: 999, acceptedByUserId: 99 }]);

    await service.closeActiveBySpot(tx, 999, 'SPOT_DELETED');
    await runScheduled();

    expect(notificationService.notify).toHaveBeenCalledWith(closedNotice(99, 3, ''));
  });

  it('리포지토리 오류는 그대로 던져요 (호출한 쪽 트랜잭션이 되돌아가도록)', async () => {
    const { service, repository } = setup();
    repository.closeActiveBySpot.mockRejectedValue(new Error('DB 오류'));

    await expect(service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED')).rejects.toThrow('DB 오류');
  });
});

describe('SosService.closeActiveByRequester', () => {
  it('같은 tx·요청자·마감 이유로 리포지토리에 마감을 맡겨요', async () => {
    const { service, repository } = setup();

    await service.closeActiveByRequester(tx, USER_ID, 'ADMIN_ACTION');

    expect(repository.closeActiveByRequester).toHaveBeenCalledTimes(1);
    expect(repository.closeActiveByRequester).toHaveBeenCalledWith(tx, USER_ID, 'ADMIN_ACTION');
    expect(repository.closeActiveBySpot).not.toHaveBeenCalled();
  });

  it('수락자가 있는 SOS가 여러 건이어도 오류 없이 끝나요', async () => {
    const { service } = setup([
      { id: 1, spotId: SPOT_ID, acceptedByUserId: 10 },
      { id: 2, spotId: SPOT_ID, acceptedByUserId: 11 },
    ]);

    await expect(
      service.closeActiveByRequester(tx, USER_ID, 'ADMIN_ACTION'),
    ).resolves.toBeUndefined();
  });

  it('여러 밥자리의 SOS면 수락자마다 그 밥자리 별칭으로 SOS_CLOSED를 예약해요', async () => {
    const { service, notificationService } = setup([
      { id: 1, spotId: SPOT_ID, acceptedByUserId: 10 },
      { id: 2, spotId: OTHER_SPOT_ID, acceptedByUserId: 11 },
    ]);

    await service.closeActiveByRequester(tx, USER_ID, 'ADMIN_ACTION');
    await runScheduled();

    expect(notificationService.notify).toHaveBeenCalledTimes(2);
    expect(notificationService.notify).toHaveBeenCalledWith(
      closedNotice(10, 1, '연남동 골목 밥자리'),
    );
    expect(notificationService.notify).toHaveBeenCalledWith(
      closedNotice(11, 2, '합정동 놀이터 밥자리'),
    );
  });

  it('리포지토리 오류는 그대로 던져요', async () => {
    const { service, repository } = setup();
    repository.closeActiveByRequester.mockRejectedValue(new Error('DB 오류'));

    await expect(service.closeActiveByRequester(tx, USER_ID, 'ADMIN_ACTION')).rejects.toThrow(
      'DB 오류',
    );
  });
});

describe('SosService.reopenByAcceptor', () => {
  it('같은 tx·수락자로 리포지토리에 되돌리기를 맡겨요 (마감 함수는 부르지 않아요)', async () => {
    const { service, repository } = setup();

    await service.reopenByAcceptor(tx, USER_ID);

    expect(repository.reopenByAcceptor).toHaveBeenCalledTimes(1);
    expect(repository.reopenByAcceptor).toHaveBeenCalledWith(tx, USER_ID);
    expect(repository.closeActiveBySpot).not.toHaveBeenCalled();
    expect(repository.closeActiveByRequester).not.toHaveBeenCalled();
  });

  it('수락 중인 SOS가 없어도 오류 없이 끝나요', async () => {
    const { service } = setup([], []);

    await expect(service.reopenByAcceptor(tx, USER_ID)).resolves.toBeUndefined();
  });

  it('여러 밥자리의 SOS를 한 번에 되돌려도 오류 없이 끝나요', async () => {
    const { service } = setup(
      [],
      [
        { id: 1, spotId: SPOT_ID, requesterId: 20 },
        { id: 2, spotId: SPOT_ID, requesterId: 21 },
      ],
    );

    await expect(service.reopenByAcceptor(tx, USER_ID)).resolves.toBeUndefined();
  });

  // ── 알림 ──
  it('다시 열린 SOS마다 요청자에게 SOS_REOPENED를 예약하고, 별칭은 SOS id가 아니라 밥자리 id로 찾아요', async () => {
    const { service, repository, notificationService } = setup(
      [],
      [
        { id: 1, spotId: SPOT_ID, requesterId: 20 },
        { id: 2, spotId: OTHER_SPOT_ID, requesterId: 21 },
      ],
    );

    await service.reopenByAcceptor(tx, USER_ID);

    expect(repository.findSpotAliases).toHaveBeenCalledWith(tx, [SPOT_ID, OTHER_SPOT_ID]);
    expect(scheduled).toHaveLength(2);
    expect(notificationService.notify).not.toHaveBeenCalled();

    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledWith(
      reopenedNotice(20, 1, '연남동 골목 밥자리'),
    );
    expect(notificationService.notify).toHaveBeenCalledWith(
      reopenedNotice(21, 2, '합정동 놀이터 밥자리'),
    );
  });

  it('별칭 읽기가 늦게 끝나도, 함수가 끝나기 전에 알림 예약까지 마쳐요 (await 빠짐 방지)', async () => {
    const { service, repository } = setup([], [{ id: 1, spotId: SPOT_ID, requesterId: 20 }]);
    repository.findSpotAliases.mockImplementation(slowAliases);

    await service.reopenByAcceptor(tx, USER_ID);

    expect(scheduled).toHaveLength(1);
  });

  it('다시 열린 SOS가 없으면 별칭을 읽지 않고 알림도 예약하지 않아요', async () => {
    const { service, repository } = setup([], []);

    await service.reopenByAcceptor(tx, USER_ID);

    expect(repository.findSpotAliases).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(0);
  });

  it('리포지토리 오류는 그대로 던져요 (호출한 쪽 트랜잭션이 되돌아가도록)', async () => {
    const { service, repository } = setup();
    repository.reopenByAcceptor.mockRejectedValue(new Error('DB 오류'));

    await expect(service.reopenByAcceptor(tx, USER_ID)).rejects.toThrow('DB 오류');
  });
});

// ── getSpotSosView ─────────────────────────────────────────────
// view를 고르는 규칙 자체는 spot-sos-view.test.ts에서 시험해요.
// 여기서는 ① 오늘(KST) 범위를 맞게 넘기는지 ② 읽은 값을 판단 함수에 잇는지 ③ 밥자리가 없으면 404인지만 봐요.

const OWNER_ID = 1;
const NEIGHBOR_ID = 2;

/** 밥자리 화면용 읽기 결과를 정해 둔 가짜 리포지토리와 서비스를 만들어요. */
function setupView({
  spot = { authorId: OWNER_ID, isHiddenByAdmin: false },
  activeSos = null,
  completedToday = [],
}: {
  spot?: SpotForSosView | null;
  activeSos?: SosForView | null;
  completedToday?: SosForView[];
} = {}) {
  const repository = {
    findSpotForSosView: vi.fn().mockResolvedValue(spot),
    findActiveSosBySpot: vi.fn().mockResolvedValue(activeSos),
    findCompletedSosBySpot: vi.fn().mockResolvedValue(completedToday),
  };
  const service = new SosService(
    repository as unknown as FeedingSosRepository,
    fakeNotificationService() as unknown as NotificationService,
    {} as PrismaService, // getSpotSosView는 트랜잭션 없이 읽어요
    {} as SpotCoreService,
    {} as NeighborhoodService,
    {} as ImageUrlService, // 상세(toDetail)를 부르지 않는 공유 함수 테스트
  );
  return { service, repository };
}

/** "지금"을 정해진 UTC 시각으로 고정해요. KST = UTC + 9시간. */
function freezeNow(isoUtc: string) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(isoUtc));
}

describe('SosService.getSpotSosView', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('세 읽기에 같은 밥자리 id를 넘겨요', async () => {
    freezeNow('2026-12-17T03:00:00Z');
    const { service, repository } = setupView();

    await service.getSpotSosView({ id: OWNER_ID }, SPOT_ID);

    expect(repository.findSpotForSosView).toHaveBeenCalledWith(SPOT_ID);
    expect(repository.findActiveSosBySpot).toHaveBeenCalledWith(SPOT_ID);
    expect(repository.findCompletedSosBySpot).toHaveBeenCalledWith(
      SPOT_ID,
      expect.any(Date),
      expect.any(Date),
    );
  });

  it('오늘 완료 범위는 KST 오늘 00:00 ~ 내일 00:00 (낮)', async () => {
    freezeNow('2026-12-17T03:00:00Z'); // KST 12-17 12:00
    const { service, repository } = setupView();

    await service.getSpotSosView({ id: NEIGHBOR_ID }, SPOT_ID);

    const [, start, end] = repository.findCompletedSosBySpot.mock.calls[0]!;
    expect((start as Date).toISOString()).toBe('2026-12-16T15:00:00.000Z'); // KST 12-17 00:00
    expect((end as Date).toISOString()).toBe('2026-12-17T15:00:00.000Z'); // KST 12-18 00:00
  });

  it('KST 자정 직후면 범위가 새 날로 넘어가요', async () => {
    freezeNow('2026-12-17T15:00:00Z'); // KST 12-18 00:00:00
    const { service, repository } = setupView();

    await service.getSpotSosView({ id: NEIGHBOR_ID }, SPOT_ID);

    const [, start, end] = repository.findCompletedSosBySpot.mock.calls[0]!;
    expect((start as Date).toISOString()).toBe('2026-12-17T15:00:00.000Z'); // KST 12-18 00:00
    expect((end as Date).toISOString()).toBe('2026-12-18T15:00:00.000Z'); // KST 12-19 00:00
  });

  it('KST 자정 직전이면 아직 그날 범위예요', async () => {
    freezeNow('2026-12-17T14:59:59Z'); // KST 12-17 23:59:59
    const { service, repository } = setupView();

    await service.getSpotSosView({ id: NEIGHBOR_ID }, SPOT_ID);

    const [, start, end] = repository.findCompletedSosBySpot.mock.calls[0]!;
    expect((start as Date).toISOString()).toBe('2026-12-16T15:00:00.000Z'); // KST 12-17 00:00
    expect((end as Date).toISOString()).toBe('2026-12-17T15:00:00.000Z'); // KST 12-18 00:00
  });

  it('읽은 값을 판단 함수에 이어 결과를 돌려줘요 (이웃 · OPEN)', async () => {
    freezeNow('2026-12-17T03:00:00Z');
    const { service } = setupView({
      activeSos: {
        id: 50,
        status: 'OPEN',
        targetDate: '2026-12-17',
        timeSlot: 'EVENING',
        acceptedByUserId: null,
      },
    });

    await expect(service.getSpotSosView({ id: NEIGHBOR_ID }, SPOT_ID)).resolves.toEqual({
      view: 'NEIGHBOR_OPEN',
      sos: { id: 50, status: 'OPEN', targetDate: '2026-12-17', timeSlot: 'EVENING' },
    });
  });

  it('보는 사람 id로 작성자인지 판단해요 (작성자 · 활성 없음)', async () => {
    freezeNow('2026-12-17T03:00:00Z');
    const { service } = setupView();

    await expect(service.getSpotSosView({ id: OWNER_ID }, SPOT_ID)).resolves.toEqual({
      view: 'OWNER_NO_SOS',
      sos: null,
    });
  });

  it('밥자리가 없으면 404 (NotFoundException)', async () => {
    freezeNow('2026-12-17T03:00:00Z');
    const { service } = setupView({ spot: null });

    await expect(service.getSpotSosView({ id: NEIGHBOR_ID }, SPOT_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('리포지토리 오류는 그대로 던져요', async () => {
    freezeNow('2026-12-17T03:00:00Z');
    const { service, repository } = setupView();
    repository.findActiveSosBySpot.mockRejectedValue(new Error('DB 오류'));

    await expect(service.getSpotSosView({ id: NEIGHBOR_ID }, SPOT_ID)).rejects.toThrow('DB 오류');
  });
});

// ── expireOverdue (Cron ②) ─────────────────────────────────────
// 만료 UPDATE 자체(조건)는 리포지토리 SQL이라 여기서는 ① KST 오늘을 넘기는지
// ② 바뀐 행마다 요청자에게 SOS_EXPIRED가 커밋 후 예약되는지 ③ 0건이면 아무것도 안 하는지 봐요.

const REQUESTER_A = 101;
const REQUESTER_B = 102;

/** 만료 결과를 정해 둔 가짜 리포지토리 · 트랜잭션과 서비스를 만들어요. */
function setupExpire(expired: { id: number; spotId: number; requesterId: number }[] = []) {
  const repository = {
    expireOverdue: vi.fn().mockResolvedValue(expired),
    findSpotAliases: vi.fn((_tx: unknown, spotIds: number[]) =>
      Promise.resolve(
        [...new Set(spotIds)]
          .filter((id) => id in ALIASES)
          .map((id) => ({ id, alias: ALIASES[id] })),
      ),
    ),
  };
  const notificationService = fakeNotificationService();
  const prismaService = {
    db: { transaction: vi.fn((fn: (t: Tx) => Promise<unknown>) => fn(tx)) },
  };
  const service = new SosService(
    repository as unknown as FeedingSosRepository,
    notificationService as unknown as NotificationService,
    prismaService as unknown as PrismaService,
    {} as SpotCoreService,
    {} as NeighborhoodService,
    {} as ImageUrlService, // 상세(toDetail)를 부르지 않는 공유 함수 테스트
  );
  return { service, repository, notificationService, prismaService };
}

/** SOS_EXPIRED 알림 한 건의 모양 (정책 04 §10.2 · 01 §6.5) */
function expiredNotice(userId: number, spotId: number, targetName: string) {
  return {
    userId,
    type: 'SOS_EXPIRED',
    title: '⏰ 급식이 완료로 확인되지 않았어요',
    targetName,
    targetType: 'SPOT',
    targetId: spotId,
  };
}

describe('SosService.expireOverdue', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('트랜잭션 하나에서 KST 오늘을 넘겨 만료해요 (자정 직전 · 직후)', async () => {
    freezeNow('2026-12-17T14:59:59Z'); // KST 12-17 23:59:59
    const before = setupExpire();
    await before.service.expireOverdue();
    expect(before.prismaService.db.transaction).toHaveBeenCalledTimes(1);
    expect(before.repository.expireOverdue).toHaveBeenCalledWith(tx, '2026-12-17');

    freezeNow('2026-12-17T15:00:01Z'); // KST 12-18 00:00:01 → 12-17 SOS가 대상이 돼요
    const after = setupExpire();
    await after.service.expireOverdue();
    expect(after.repository.expireOverdue).toHaveBeenCalledWith(tx, '2026-12-18');
  });

  it('바뀐 행마다 요청자에게만 SOS_EXPIRED를 커밋 후로 예약하고, 건수를 돌려줘요', async () => {
    freezeNow('2026-12-17T15:05:00Z');
    const { service, repository, notificationService } = setupExpire([
      { id: 1, spotId: SPOT_ID, requesterId: REQUESTER_A },
      { id: 2, spotId: OTHER_SPOT_ID, requesterId: REQUESTER_B },
    ]);

    await expect(service.expireOverdue()).resolves.toBe(2);

    expect(repository.findSpotAliases).toHaveBeenCalledTimes(1); // 별칭은 한 번에 읽어요
    expect(repository.findSpotAliases).toHaveBeenCalledWith(tx, [SPOT_ID, OTHER_SPOT_ID]);
    expect(scheduled).toHaveLength(2);
    expect(scheduled.every((job) => job.tx === tx)).toBe(true);
    expect(notificationService.notify).not.toHaveBeenCalled(); // 커밋 전

    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledTimes(2);
    expect(notificationService.notify).toHaveBeenCalledWith(
      expiredNotice(REQUESTER_A, SPOT_ID, ALIASES[SPOT_ID]!),
    );
    expect(notificationService.notify).toHaveBeenCalledWith(
      expiredNotice(REQUESTER_B, OTHER_SPOT_ID, ALIASES[OTHER_SPOT_ID]!),
    );
  });

  it('밥자리 별칭을 찾지 못하면 빈 문자열로 보내요', async () => {
    freezeNow('2026-12-17T15:05:00Z');
    const { service, notificationService } = setupExpire([
      { id: 1, spotId: 999, requesterId: REQUESTER_A },
    ]);

    await service.expireOverdue();
    await runScheduled();

    expect(notificationService.notify).toHaveBeenCalledWith(expiredNotice(REQUESTER_A, 999, ''));
  });

  it('만료할 게 없으면 0을 돌려주고 별칭 읽기 · 알림은 하지 않아요 (5분마다 반복 실행)', async () => {
    freezeNow('2026-12-17T15:05:00Z');
    const { service, repository } = setupExpire([]);

    await expect(service.expireOverdue()).resolves.toBe(0);
    expect(repository.findSpotAliases).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(0);
  });

  it('리포지토리 오류는 그대로 던지고 알림을 예약하지 않아요', async () => {
    freezeNow('2026-12-17T15:05:00Z');
    const { service, repository } = setupExpire();
    repository.expireOverdue.mockRejectedValue(new Error('DB 오류'));

    await expect(service.expireOverdue()).rejects.toThrow('DB 오류');
    expect(scheduled).toHaveLength(0);
  });
});

// ── notifyTimePassed (Cron ①) ──────────────────────────────────
// 후보 조건(오늘 · 활성 · 표시 전 · 급식 기록 없음)과 표시 UPDATE는 리포지토리 SQL이라 여기서는
// ① KST 지금 시각으로 지난 시간대를 고르는지(12시 전이면 DB를 열지 않음)
// ② 표시에 성공한 SOS만 요청자 · 수락자에게 SOS_TIME_PASSED를 커밋 후 예약하는지 봐요.

const ACCEPTOR = 201;

type TimePassedRow = {
  id: number;
  spotId: number;
  requesterId: number;
  acceptedByUserId: number | null;
};

/**
 * 후보와 표시 결과를 정해 둔 가짜 리포지토리 · 트랜잭션과 서비스를 만들어요.
 * markedIds에 없는 SOS는 표시가 0행이에요 (다른 회차가 먼저 보냈거나, 그사이 완료 · 마감).
 */
function setupTimePassed(candidates: TimePassedRow[] = [], markedIds?: number[]) {
  const marked = new Set(markedIds ?? candidates.map((sos) => sos.id));
  const repository = {
    findTimePassedCandidates: vi.fn().mockResolvedValue(candidates),
    markTimeSlotNotified: vi.fn((_tx: unknown, sosId: number) =>
      Promise.resolve(candidates.filter((sos) => sos.id === sosId && marked.has(sos.id))),
    ),
    findSpotAliases: vi.fn((_tx: unknown, spotIds: number[]) =>
      Promise.resolve(
        [...new Set(spotIds)]
          .filter((id) => id in ALIASES)
          .map((id) => ({ id, alias: ALIASES[id] })),
      ),
    ),
  };
  const notificationService = fakeNotificationService();
  const prismaService = {
    db: { transaction: vi.fn((fn: (t: Tx) => Promise<unknown>) => fn(tx)) },
  };
  const service = new SosService(
    repository as unknown as FeedingSosRepository,
    notificationService as unknown as NotificationService,
    prismaService as unknown as PrismaService,
    {} as SpotCoreService,
    {} as NeighborhoodService,
    {} as ImageUrlService, // 상세(toDetail)를 부르지 않는 Cron 테스트
  );
  return { service, repository, notificationService, prismaService };
}

/** SOS_TIME_PASSED 알림 한 건의 모양 (정책 04 §10.1 · 01 §6.5, 제목 이모지는 2026-12-23 사용자 결정) */
function timePassedNotice(
  userId: number,
  sosId: number,
  targetName: string,
  to: 'REQUESTER' | 'ACCEPTOR',
) {
  return {
    userId,
    type: 'SOS_TIME_PASSED',
    title:
      to === 'REQUESTER'
        ? '⏰ 요청한 시간대가 지났는데 아직 완료 소식이 없어요'
        : '⏰ 급식 완료를 알려 주세요',
    targetName,
    targetType: 'SOS',
    targetId: sosId,
  };
}

describe('SosService.notifyTimePassed', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('12시 전에는 트랜잭션을 열지 않고 0을 돌려줘요 (지난 시간대가 없음)', async () => {
    freezeNow('2026-12-23T02:59:59Z'); // KST 12-23 11:59:59
    const { service, prismaService, repository } = setupTimePassed();

    await expect(service.notifyTimePassed()).resolves.toBe(0);
    expect(prismaService.db.transaction).not.toHaveBeenCalled();
    expect(repository.findTimePassedCandidates).not.toHaveBeenCalled();
  });

  it.each([
    ['2026-12-23T03:00:00Z', 'KST 12:00', ['MORNING']],
    ['2026-12-23T08:59:59Z', 'KST 17:59', ['MORNING']],
    ['2026-12-23T09:00:00Z', 'KST 18:00', ['MORNING', 'AFTERNOON']],
    ['2026-12-23T14:59:59Z', 'KST 23:59', ['MORNING', 'AFTERNOON']],
  ])('%s (%s)에는 KST 오늘과 지난 시간대 %j를 넘겨요', async (isoUtc, _label, slots) => {
    freezeNow(isoUtc);
    const { service, repository, prismaService } = setupTimePassed();

    await service.notifyTimePassed();

    expect(prismaService.db.transaction).toHaveBeenCalledTimes(1);
    expect(repository.findTimePassedCandidates).toHaveBeenCalledWith(tx, '2026-12-23', slots);
  });

  it('자정이 지나면 새 날짜 기준이라 다시 12시 전 (어제 SOS는 Cron ② 몫)', async () => {
    freezeNow('2026-12-23T15:00:00Z'); // KST 12-24 00:00
    const { service, prismaService } = setupTimePassed();

    await expect(service.notifyTimePassed()).resolves.toBe(0);
    expect(prismaService.db.transaction).not.toHaveBeenCalled();
  });

  it('요청자에게는 늘, 수락자가 있으면 수락자에게도 커밋 후로 예약하고, SOS 수를 돌려줘요', async () => {
    freezeNow('2026-12-23T05:00:00Z'); // KST 14:00
    const { service, repository, notificationService } = setupTimePassed([
      { id: 1, spotId: SPOT_ID, requesterId: REQUESTER_A, acceptedByUserId: ACCEPTOR }, // ACCEPTED
      { id: 2, spotId: OTHER_SPOT_ID, requesterId: REQUESTER_B, acceptedByUserId: null }, // OPEN
    ]);

    await expect(service.notifyTimePassed()).resolves.toBe(2);

    expect(repository.findSpotAliases).toHaveBeenCalledTimes(1); // 별칭은 한 번에 읽어요
    expect(repository.markTimeSlotNotified).toHaveBeenCalledWith(tx, 1);
    expect(repository.markTimeSlotNotified).toHaveBeenCalledWith(tx, 2);
    expect(scheduled).toHaveLength(3);
    expect(scheduled.every((job) => job.tx === tx)).toBe(true);
    expect(notificationService.notify).not.toHaveBeenCalled(); // 커밋 전

    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledTimes(3);
    expect(notificationService.notify).toHaveBeenCalledWith(
      timePassedNotice(REQUESTER_A, 1, ALIASES[SPOT_ID]!, 'REQUESTER'),
    );
    expect(notificationService.notify).toHaveBeenCalledWith(
      timePassedNotice(ACCEPTOR, 1, ALIASES[SPOT_ID]!, 'ACCEPTOR'),
    );
    expect(notificationService.notify).toHaveBeenCalledWith(
      timePassedNotice(REQUESTER_B, 2, ALIASES[OTHER_SPOT_ID]!, 'REQUESTER'),
    );
  });

  it('표시가 0행인 SOS는 알리지 않고 수에서도 빼요 (중복 · 그사이 완료 방지)', async () => {
    freezeNow('2026-12-23T05:00:00Z');
    const { service, notificationService } = setupTimePassed(
      [
        { id: 1, spotId: SPOT_ID, requesterId: REQUESTER_A, acceptedByUserId: ACCEPTOR },
        { id: 2, spotId: OTHER_SPOT_ID, requesterId: REQUESTER_B, acceptedByUserId: null },
      ],
      [2], // 1번은 다른 회차가 먼저 표시했거나 그사이 완료됨
    );

    await expect(service.notifyTimePassed()).resolves.toBe(1);
    await runScheduled();

    expect(notificationService.notify).toHaveBeenCalledTimes(1);
    expect(notificationService.notify).toHaveBeenCalledWith(
      timePassedNotice(REQUESTER_B, 2, ALIASES[OTHER_SPOT_ID]!, 'REQUESTER'),
    );
  });

  it('후보가 없으면 0을 돌려주고 별칭 읽기 · 표시 · 알림을 하지 않아요 (5분마다 반복 실행)', async () => {
    freezeNow('2026-12-23T05:00:00Z');
    const { service, repository } = setupTimePassed([]);

    await expect(service.notifyTimePassed()).resolves.toBe(0);
    expect(repository.findSpotAliases).not.toHaveBeenCalled();
    expect(repository.markTimeSlotNotified).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(0);
  });

  it('밥자리 별칭을 찾지 못하면 빈 문자열로 보내요', async () => {
    freezeNow('2026-12-23T05:00:00Z');
    const { service, notificationService } = setupTimePassed([
      { id: 1, spotId: 999, requesterId: REQUESTER_A, acceptedByUserId: null },
    ]);

    await service.notifyTimePassed();
    await runScheduled();

    expect(notificationService.notify).toHaveBeenCalledWith(
      timePassedNotice(REQUESTER_A, 1, '', 'REQUESTER'),
    );
  });

  it('리포지토리 오류는 그대로 던지고 알림을 예약하지 않아요', async () => {
    freezeNow('2026-12-23T05:00:00Z');
    const { service, repository } = setupTimePassed();
    repository.findTimePassedCandidates.mockRejectedValue(new Error('DB 오류'));

    await expect(service.notifyTimePassed()).rejects.toThrow('DB 오류');
    expect(scheduled).toHaveLength(0);
  });
});
