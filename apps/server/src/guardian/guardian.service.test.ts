// ══════════════════════════════════════════════════════════════
// 👤 담당: D — GuardianApplicationService 단위 테스트
// 📍 이 파일: apps/server/src/guardian/guardian.service.test.ts
// 🔨 상태: reject 단위 테스트 (2026-12-17) — 정책 04 §6.17 기준. approve는 구현 후 추가.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요. 리포지토리는 가짜(vi.fn)로 바꿔 끼워요.
// 알림(afterCommit·notify)은 A 확정 전이라 아직 시험하지 않아요.
// TODO(A afterCommit·notify 확정 후): 반려 성공 시 신청자에게 PROMOTION_RESULT를 1번 예약하는지,
//   409일 때는 알림을 예약하지 않는지 테스트 추가

import { ConflictException } from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { describe, expect, it, vi } from 'vitest';

import type { GuardianRepository, RejectedApplication } from './guardian.repository.js';
import { GuardianApplicationService } from './guardian.service.js';

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<GuardianApplicationService['reject']>[0];
const tx = {} as Tx;
const APPLICATION_ID = 5;
const ADMIN_ID = 9;

/** 반려 결과를 정해 둔 가짜 리포지토리와, 그걸 넣은 서비스를 만들어요. */
function setup(rejected: RejectedApplication[]) {
  const repository = {
    rejectPending: vi.fn().mockResolvedValue(rejected),
  };
  const service = new GuardianApplicationService(repository as unknown as GuardianRepository);
  return { service, repository };
}

describe('GuardianApplicationService.reject', () => {
  it('같은 tx·신청 id·운영자 id로 리포지토리에 반려를 맡겨요', async () => {
    const { service, repository } = setup([{ id: APPLICATION_ID, userId: 42 }]);

    await service.reject(tx, APPLICATION_ID, ADMIN_ID);

    expect(repository.rejectPending).toHaveBeenCalledTimes(1);
    expect(repository.rejectPending).toHaveBeenCalledWith(tx, APPLICATION_ID, ADMIN_ID);
  });

  it('심사 중인 신청을 반려하면 오류 없이 끝나요', async () => {
    const { service } = setup([{ id: APPLICATION_ID, userId: 42 }]);

    await expect(service.reject(tx, APPLICATION_ID, ADMIN_ID)).resolves.toBeUndefined();
  });

  it('바뀐 행이 없으면(이미 처리됨·없는 신청) 409 ConflictException', async () => {
    const { service } = setup([]);

    await expect(service.reject(tx, APPLICATION_ID, ADMIN_ID)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('409 응답 code는 APPLICATION_STATE_CHANGED (E 어드민이 그대로 전달)', async () => {
    const { service } = setup([]);

    const error = await service.reject(tx, APPLICATION_ID, ADMIN_ID).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getStatus()).toBe(409);
    expect((error as ConflictException).getResponse()).toEqual({
      code: ERROR_CODE.APPLICATION_STATE_CHANGED,
    });
  });

  it('리포지토리 오류는 그대로 던져요 (호출한 쪽 트랜잭션이 되돌아가도록)', async () => {
    const { service, repository } = setup([]);
    repository.rejectPending.mockRejectedValue(new Error('DB 오류'));

    await expect(service.reject(tx, APPLICATION_ID, ADMIN_ID)).rejects.toThrow('DB 오류');
  });
});

describe('GuardianApplicationService.approve', () => {
  it('아직 구현 전이라 NotImplemented(501)를 던져요', async () => {
    const { service } = setup([]);

    await expect(service.approve(tx, APPLICATION_ID, ADMIN_ID)).rejects.toMatchObject({
      status: 501,
    });
  });
});
