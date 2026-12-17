// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SosService 단위 테스트
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.service.test.ts
// 🔨 상태: closeActiveBySpot · closeActiveByRequester · reopenByAcceptor · getSpotSosView 단위 테스트 (2026-12-17) — 정책 04 기준.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요. 리포지토리는 가짜(vi.fn)로 바꿔 끼워요.
// 알림(afterCommit·notify)은 A 확정 전이라 아직 시험하지 않아요.
// TODO(A afterCommit·notify 확정 후): 수락자 있는 SOS만 SOS_CLOSED 알림을 예약하는지,
//   다시 열린 SOS마다 요청자에게 SOS_REOPENED 알림을 예약하는지 테스트 추가

import { NotFoundException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ClosedSos, FeedingSosRepository, ReopenedSos } from './feeding-sos.repository.js';
import { SosService } from './feeding-sos.service.js';
import type { SosForView, SpotForSosView } from './spot-sos-view.js';

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<SosService['closeActiveBySpot']>[0];
const tx = {} as Tx;
const SPOT_ID = 12;
const USER_ID = 7;

/** 마감·다시 열기 결과를 정해 둔 가짜 리포지토리와, 그걸 넣은 서비스를 만들어요. */
function setup(closed: ClosedSos[] = [], reopened: ReopenedSos[] = []) {
  const repository = {
    closeActiveBySpot: vi.fn().mockResolvedValue(closed),
    closeActiveByRequester: vi.fn().mockResolvedValue(closed),
    reopenByAcceptor: vi.fn().mockResolvedValue(reopened),
  };
  const service = new SosService(repository as unknown as FeedingSosRepository);
  return { service, repository };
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
      { id: 1, acceptedByUserId: null },
      { id: 2, acceptedByUserId: 99 },
    ]);

    await expect(service.closeActiveBySpot(tx, SPOT_ID, 'SPOT_DELETED')).resolves.toBeUndefined();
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
      { id: 1, acceptedByUserId: 10 },
      { id: 2, acceptedByUserId: 11 },
    ]);

    await expect(
      service.closeActiveByRequester(tx, USER_ID, 'ADMIN_ACTION'),
    ).resolves.toBeUndefined();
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
        { id: 1, requesterId: 20 },
        { id: 2, requesterId: 21 },
      ],
    );

    await expect(service.reopenByAcceptor(tx, USER_ID)).resolves.toBeUndefined();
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
  const service = new SosService(repository as unknown as FeedingSosRepository);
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
