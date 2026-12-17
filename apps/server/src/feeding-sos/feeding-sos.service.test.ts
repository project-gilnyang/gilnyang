// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SosService 단위 테스트
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.service.test.ts
// 🔨 상태: closeActiveBySpot · closeActiveByRequester 단위 테스트 (2026-12-17) — 정책 04 기준.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요. 리포지토리는 가짜(vi.fn)로 바꿔 끼워요.
// 알림(afterCommit·notify)은 A 확정 전이라 아직 시험하지 않아요.
// TODO(A afterCommit·notify 확정 후): 수락자 있는 SOS만 SOS_CLOSED 알림을 예약하는지 테스트 추가

import { describe, expect, it, vi } from 'vitest';

import type { ClosedSos, FeedingSosRepository } from './feeding-sos.repository.js';
import { SosService } from './feeding-sos.service.js';

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<SosService['closeActiveBySpot']>[0];
const tx = {} as Tx;
const SPOT_ID = 12;
const USER_ID = 7;

/** 마감 결과를 정해 둔 가짜 리포지토리와, 그걸 넣은 서비스를 만들어요. */
function setup(closed: ClosedSos[] = []) {
  const repository = {
    closeActiveBySpot: vi.fn().mockResolvedValue(closed),
    closeActiveByRequester: vi.fn().mockResolvedValue(closed),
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
