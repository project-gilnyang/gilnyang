// ══════════════════════════════════════════════════════════════
// 👤 담당: D — GuardianApplicationService 단위 테스트
// 📍 이 파일: apps/server/src/guardian/guardian.service.test.ts
// 🔨 상태: reject · approve 단위 테스트 (2026-12-17) — 정책 04 §6.17 기준.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요. 리포지토리는 가짜(vi.fn)로 바꿔 끼워요.
// 알림(afterCommit·notify)은 A 확정 전이라 아직 시험하지 않아요.
// TODO(A afterCommit·notify 확정 후): 승인·반려 성공 시 신청자에게 PROMOTION_RESULT를 1번 예약하는지,
//   409일 때는 알림을 예약하지 않는지 테스트 추가
// TODO(C setInitial·A promote 확정 후): 승인 시 신청 동네로 setInitial, 'EVIDENCE'로 promote를 부르는지,
//   409일 때는 부르지 않는지 테스트 추가

import { ConflictException } from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { describe, expect, it, vi } from 'vitest';

import type {
  ApplicantForReview,
  ApplicationRegion,
  ApprovedApplication,
  GuardianRepository,
  RejectedApplication,
} from './guardian.repository.js';
import { GuardianApplicationService } from './guardian.service.js';

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<GuardianApplicationService['reject']>[0];
const tx = {} as Tx;
const APPLICATION_ID = 5;
const ADMIN_ID = 9;
const USER_ID = 42; // 신청자. 신청 id(5)와 일부러 다르게 둬요.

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

// ── approve ────────────────────────────────────────────────────

const activeButler: ApplicantForReview = { status: 'ACTIVE', role: 'BUTLER' };
const regions: ApplicationRegion[] = [
  { slot: 1, regionCode: '1111010100', regionName: '청운동', lat: 37.58, lng: 126.97 },
];

/** 승인 결과·신청자·동네를 정해 둔 가짜 리포지토리와 서비스를 만들어요. */
function setupApprove({
  approved = [{ id: APPLICATION_ID, userId: USER_ID }],
  applicant = activeButler,
}: {
  approved?: ApprovedApplication[];
  applicant?: ApplicantForReview | null;
} = {}) {
  const repository = {
    approvePending: vi.fn().mockResolvedValue(approved),
    findApplicantForReview: vi.fn().mockResolvedValue(applicant),
    findApplicationRegions: vi.fn().mockResolvedValue(regions),
  };
  const service = new GuardianApplicationService(repository as unknown as GuardianRepository);
  return { service, repository };
}

/** approve가 409 APPLICATION_STATE_CHANGED로 거절되는지 확인해요. */
async function expectConflict(promise: Promise<unknown>) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ConflictException);
  expect((error as ConflictException).getResponse()).toEqual({
    code: ERROR_CODE.APPLICATION_STATE_CHANGED,
  });
}

describe('GuardianApplicationService.approve', () => {
  it('같은 tx·신청 id·운영자 id로 승인을 맡겨요', async () => {
    const { service, repository } = setupApprove();

    await service.approve(tx, APPLICATION_ID, ADMIN_ID);

    expect(repository.approvePending).toHaveBeenCalledWith(tx, APPLICATION_ID, ADMIN_ID);
  });

  it('신청자 확인은 신청 id가 아니라 신청자 id(userId)로 해요', async () => {
    const { service, repository } = setupApprove();

    await service.approve(tx, APPLICATION_ID, ADMIN_ID);

    expect(repository.findApplicantForReview).toHaveBeenCalledWith(tx, USER_ID);
    expect(repository.findApplicantForReview).not.toHaveBeenCalledWith(tx, APPLICATION_ID);
  });

  it('신청 동네는 신청 id로 같은 tx에서 읽어요', async () => {
    const { service, repository } = setupApprove();

    await service.approve(tx, APPLICATION_ID, ADMIN_ID);

    expect(repository.findApplicationRegions).toHaveBeenCalledWith(tx, APPLICATION_ID);
  });

  it('ACTIVE인 집사(BUTLER)의 심사 중 신청이면 오류 없이 끝나요', async () => {
    const { service } = setupApprove();

    await expect(service.approve(tx, APPLICATION_ID, ADMIN_ID)).resolves.toBeUndefined();
  });

  it('이미 처리된 신청(바뀐 행 0개)이면 409, 신청자·동네는 읽지 않아요', async () => {
    const { service, repository } = setupApprove({ approved: [] });

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
    expect(repository.findApplicantForReview).not.toHaveBeenCalled();
    expect(repository.findApplicationRegions).not.toHaveBeenCalled();
  });

  it('승급 A로 이미 수호집사(GUARDIAN_BUTLER)면 409', async () => {
    const { service } = setupApprove({ applicant: { status: 'ACTIVE', role: 'GUARDIAN_BUTLER' } });

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
  });

  it('정지(SUSPENDED)된 신청자면 409', async () => {
    const { service } = setupApprove({ applicant: { status: 'SUSPENDED', role: 'BUTLER' } });

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
  });

  it('탈퇴(WITHDRAWN)한 신청자면 409', async () => {
    const { service } = setupApprove({ applicant: { status: 'WITHDRAWN', role: 'BUTLER' } });

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
  });

  it('신청자를 찾지 못하면 409', async () => {
    const { service } = setupApprove({ applicant: null });

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
  });

  it('신청자 확인에서 409가 나면 동네는 읽지 않아요', async () => {
    const { service, repository } = setupApprove({
      applicant: { status: 'SUSPENDED', role: 'BUTLER' },
    });

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
    expect(repository.findApplicationRegions).not.toHaveBeenCalled();
  });

  it('리포지토리 오류는 그대로 던져요', async () => {
    const { service, repository } = setupApprove();
    repository.approvePending.mockRejectedValue(new Error('DB 오류'));

    await expect(service.approve(tx, APPLICATION_ID, ADMIN_ID)).rejects.toThrow('DB 오류');
  });
});
