// ══════════════════════════════════════════════════════════════
// 👤 담당: D — GuardianApplicationService 단위 테스트
// 📍 이 파일: apps/server/src/guardian/guardian.service.test.ts
// 🔨 상태: reject · approve 단위 테스트 (2026-12-17) · 알림 예약 테스트(2026-12-20) · 409 문구 확인 · promote 연결 · false면 409 확인(2026-12-21) · approve setInitial 연결 확인(2026-12-23) · 탈퇴 정리 removeAllByUser(2026-12-24) · 증빙 폴더 정리(2026-12-30) · reject 이미 수호집사면 알림 없음(2026-12-28) — 정책 04 §6.17 · 01 §6.5 기준.
//          승급 API 4개 테스트는 guardian.service.api.test.ts.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요. 리포지토리는 가짜(vi.fn)로 바꿔 끼워요.
// 알림은 afterCommit을 가짜로 바꿔, 누구에게 어떤 알림이 예약되는지 확인해요.

import { ConflictException } from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  ApplicantForReview,
  ApplicationRegion,
  ApprovedApplication,
  GuardianRepository,
  RejectedApplication,
} from './guardian.repository.js';
import type { NotificationService } from '../notifications/notifications.service.js';
import type { UsersService } from '../users/users.service.js';
import type { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import type { NeighborhoodSearchService } from '../neighborhoods/neighborhood-search.service.js';
import type { InviteCodeService } from '../invite-codes/invite-codes.service.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { S3StorageService } from '../uploads/s3-storage.service.js';
import { GuardianApplicationService } from './guardian.service.js';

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
type Tx = Parameters<GuardianApplicationService['reject']>[0];
const tx = {} as Tx;
const APPLICATION_ID = 5;
const ADMIN_ID = 9;
const USER_ID = 42; // 신청자. 신청 id(5)와 일부러 다르게 둬요.

/** PROMOTION_RESULT 알림 한 건의 모양 (정책 01 §6.5, Figma MY9) */
const PROMOTION_NOTICE = {
  userId: USER_ID,
  type: 'PROMOTION_RESULT',
  title: '🌿 수호집사 승급 심사가 끝났어요',
  targetName: '승급 신청',
  targetType: 'MY_HOME',
  targetId: null,
};

/** 승급(promote)을 기록만 하는 가짜 A 사용자 서비스 */
function fakeUsersService() {
  return { promote: vi.fn().mockResolvedValue(true) };
}

/** 알림 저장(notify)을 기록만 하는 가짜 알림 서비스 */
function fakeNotificationService() {
  return { notify: vi.fn().mockResolvedValue(undefined) };
}

/** 동네 저장(setInitial)을 기록만 하는 가짜 C 동네 서비스 */
function fakeNeighborhoodService() {
  return { setInitial: vi.fn().mockResolvedValue(undefined) };
}

/** 가짜 의존성으로 서비스를 만들어요. approve · reject는 E 초대 코드 · DB 트랜잭션을 쓰지 않아요. */
function buildService(repository: object) {
  const notificationService = fakeNotificationService();
  const usersService = fakeUsersService();
  const neighborhoodService = fakeNeighborhoodService();
  const service = new GuardianApplicationService(
    repository as unknown as GuardianRepository,
    notificationService as unknown as NotificationService,
    usersService as unknown as UsersService,
    neighborhoodService as unknown as NeighborhoodService,
    {} as InviteCodeService,
    {} as PrismaService,
    {} as NeighborhoodSearchService,
    {} as S3StorageService,
  );
  return { service, notificationService, usersService, neighborhoodService };
}

beforeEach(() => {
  scheduled.length = 0;
});

/** 반려 결과를 정해 둔 가짜 리포지토리와, 그걸 넣은 서비스를 만들어요. */
function setup(rejected: RejectedApplication[]) {
  const repository = {
    rejectPending: vi.fn().mockResolvedValue(rejected),
    // 기본은 심사 중인 일반 집사
    findApplicantForReview: vi.fn().mockResolvedValue({ status: 'ACTIVE', role: 'BUTLER' }),
  };
  return { ...buildService(repository), repository };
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
      message: '이미 처리되었거나 상태가 바뀐 신청이에요.',
    });
  });

  it('리포지토리 오류는 그대로 던져요 (호출한 쪽 트랜잭션이 되돌아가도록)', async () => {
    const { service, repository } = setup([]);
    repository.rejectPending.mockRejectedValue(new Error('DB 오류'));

    await expect(service.reject(tx, APPLICATION_ID, ADMIN_ID)).rejects.toThrow('DB 오류');
  });

  // ── 알림 ──
  it('반려하면 신청자에게 PROMOTION_RESULT를 1번 예약하고, 커밋 전에는 저장하지 않아요', async () => {
    const { service, notificationService } = setup([{ id: APPLICATION_ID, userId: USER_ID }]);

    await service.reject(tx, APPLICATION_ID, ADMIN_ID);

    expect(scheduled).toHaveLength(1);
    expect(scheduled[0]?.tx).toBe(tx);
    expect(notificationService.notify).not.toHaveBeenCalled();

    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledTimes(1);
    expect(notificationService.notify).toHaveBeenCalledWith(PROMOTION_NOTICE);
  });

  it('409면 알림을 예약하지 않아요', async () => {
    const { service } = setup([]);

    await service.reject(tx, APPLICATION_ID, ADMIN_ID).catch(() => undefined);

    expect(scheduled).toHaveLength(0);
  });

  it('신청자를 같은 tx로 다시 읽어 알림 여부를 정해요', async () => {
    const { service, repository } = setup([{ id: APPLICATION_ID, userId: USER_ID }]);

    await service.reject(tx, APPLICATION_ID, ADMIN_ID);

    expect(repository.findApplicantForReview).toHaveBeenCalledWith(tx, USER_ID);
  });

  it('신청자가 이미 수호집사(승급 A로 먼저 승급)면 반려는 하되 알림은 예약하지 않아요', async () => {
    const { service, repository, notificationService } = setup([
      { id: APPLICATION_ID, userId: USER_ID },
    ]);
    repository.findApplicantForReview.mockResolvedValue({
      status: 'ACTIVE',
      role: 'GUARDIAN_BUTLER',
    });

    await expect(service.reject(tx, APPLICATION_ID, ADMIN_ID)).resolves.toBeUndefined();

    expect(repository.rejectPending).toHaveBeenCalledTimes(1);
    expect(scheduled).toHaveLength(0);
    await runScheduled();
    expect(notificationService.notify).not.toHaveBeenCalled();
  });

  it('정지된 집사에게는 지금처럼 알림을 예약해요 (역할만 봐요)', async () => {
    const { service, repository } = setup([{ id: APPLICATION_ID, userId: USER_ID }]);
    repository.findApplicantForReview.mockResolvedValue({ status: 'SUSPENDED', role: 'BUTLER' });

    await service.reject(tx, APPLICATION_ID, ADMIN_ID);

    expect(scheduled).toHaveLength(1);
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
  return { ...buildService(repository), repository };
}

/** approve가 409 APPLICATION_STATE_CHANGED로 거절되는지 확인해요. */
async function expectConflict(promise: Promise<unknown>) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ConflictException);
  expect((error as ConflictException).getResponse()).toEqual({
    code: ERROR_CODE.APPLICATION_STATE_CHANGED,
    message: '이미 처리되었거나 상태가 바뀐 신청이에요.',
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

  // ── 알림 ──
  it('승인하면 신청 id가 아니라 신청자(userId)에게 PROMOTION_RESULT를 1번 예약해요', async () => {
    const { service, notificationService } = setupApprove();

    await service.approve(tx, APPLICATION_ID, ADMIN_ID);

    expect(scheduled).toHaveLength(1);
    expect(scheduled[0]?.tx).toBe(tx);
    expect(notificationService.notify).not.toHaveBeenCalled();

    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledTimes(1);
    expect(notificationService.notify).toHaveBeenCalledWith(PROMOTION_NOTICE);
  });

  it('이미 처리된 신청(409)이면 알림을 예약하지 않아요', async () => {
    const { service } = setupApprove({ approved: [] });

    await service.approve(tx, APPLICATION_ID, ADMIN_ID).catch(() => undefined);

    expect(scheduled).toHaveLength(0);
  });

  it('신청자 확인에서 409(정지 등)가 나도 알림을 예약하지 않아요', async () => {
    const { service } = setupApprove({ applicant: { status: 'SUSPENDED', role: 'BUTLER' } });

    await service.approve(tx, APPLICATION_ID, ADMIN_ID).catch(() => undefined);

    expect(scheduled).toHaveLength(0);
  });

  it('승인하면 같은 tx에서 신청자(userId)를 EVIDENCE로 수호집사 승급해요', async () => {
    const { service, usersService } = setupApprove();

    await service.approve(tx, APPLICATION_ID, ADMIN_ID);

    expect(usersService.promote).toHaveBeenCalledTimes(1);
    expect(usersService.promote).toHaveBeenCalledWith(tx, USER_ID, 'EVIDENCE');
  });

  it('이미 처리된 신청 · 신청자 확인에서 409면 승급하지 않아요', async () => {
    const processed = setupApprove({ approved: [] });
    await processed.service.approve(tx, APPLICATION_ID, ADMIN_ID).catch(() => undefined);
    expect(processed.usersService.promote).not.toHaveBeenCalled();

    const suspended = setupApprove({ applicant: { status: 'SUSPENDED', role: 'BUTLER' } });
    await suspended.service.approve(tx, APPLICATION_ID, ADMIN_ID).catch(() => undefined);
    expect(suspended.usersService.promote).not.toHaveBeenCalled();
  });

  it('승급된 행이 없으면(promote가 false) 409 APPLICATION_STATE_CHANGED, 알림은 예약하지 않아요', async () => {
    const { service, usersService } = setupApprove();
    usersService.promote.mockResolvedValue(false);

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
    expect(scheduled).toHaveLength(0);
  });
});

// ── approve → C setInitial (2026-12-23) ───────────────────────

describe('GuardianApplicationService.approve — 활동 동네', () => {
  it('승인하면 같은 tx에서 신청자(userId)에게 신청 동네를 setInitial로 넣어요', async () => {
    const { service, neighborhoodService } = setupApprove();

    await service.approve(tx, APPLICATION_ID, ADMIN_ID);

    expect(neighborhoodService.setInitial).toHaveBeenCalledTimes(1);
    expect(neighborhoodService.setInitial).toHaveBeenCalledWith(tx, USER_ID, regions);
  });

  it('이미 처리된 신청 · 신청자 확인 409면 setInitial을 부르지 않아요', async () => {
    for (const options of [
      { approved: [] },
      { applicant: { status: 'SUSPENDED', role: 'BUTLER' } as const },
    ]) {
      const { service, neighborhoodService } = setupApprove(options);
      await service.approve(tx, APPLICATION_ID, ADMIN_ID).catch(() => undefined);
      expect(neighborhoodService.setInitial).not.toHaveBeenCalled();
    }
  });

  it('promote를 setInitial보다 먼저 불러요 (승급 A와 같은 잠금 순서)', async () => {
    const { service, neighborhoodService, usersService } = setupApprove();

    await service.approve(tx, APPLICATION_ID, ADMIN_ID);

    expect(usersService.promote.mock.invocationCallOrder[0]).toBeLessThan(
      neighborhoodService.setInitial.mock.invocationCallOrder[0],
    );
  });

  it('promote가 false(먼저 수호집사가 됨)면 409로 끝나고 setInitial을 부르지 않아요', async () => {
    const { service, neighborhoodService, usersService } = setupApprove();
    usersService.promote.mockResolvedValue(false);

    await expectConflict(service.approve(tx, APPLICATION_ID, ADMIN_ID));
    expect(neighborhoodService.setInitial).not.toHaveBeenCalled();
  });

  it('setInitial이 실패하면 그 오류를 그대로 던지고 알림을 예약하지 않아요 (승급은 tx 롤백으로 취소)', async () => {
    const { service, neighborhoodService } = setupApprove();
    const failure = new ConflictException('이미 활동 동네가 있어요.');
    neighborhoodService.setInitial.mockRejectedValueOnce(failure);

    await expect(service.approve(tx, APPLICATION_ID, ADMIN_ID)).rejects.toBe(failure);
    expect(scheduled).toHaveLength(0);
  });
});

// ── 탈퇴 정리 (01 §6.7 · 04 §9.1, 2026-12-24 · 폴더 정리 2026-12-30) ─────────

const EVIDENCE_PREFIX = `private/evidence/${USER_ID}/`;

/** 탈퇴 정리용 가짜 리포지토리 · S3로 서비스를 만들어요. */
function buildRemoveService({
  applicationIds,
  imageKeys,
  failedKeys = [],
  prefixFailedKeys = [],
}: {
  applicationIds: number[];
  imageKeys: string[];
  failedKeys?: string[];
  prefixFailedKeys?: string[];
}) {
  const repository = {
    findApplicationIdsByUser: vi.fn().mockResolvedValue(applicationIds),
    findApplicationImageKeys: vi.fn().mockResolvedValue(imageKeys),
    deleteApplications: vi.fn().mockResolvedValue(undefined),
  };
  const s3Storage = {
    deleteObjects: vi.fn().mockResolvedValue(failedKeys),
    deleteByPrefix: vi.fn().mockResolvedValue(prefixFailedKeys),
  };
  const service = new GuardianApplicationService(
    repository as unknown as GuardianRepository,
    fakeNotificationService() as unknown as NotificationService,
    fakeUsersService() as unknown as UsersService,
    fakeNeighborhoodService() as unknown as NeighborhoodService,
    {} as InviteCodeService,
    {} as PrismaService,
    {} as NeighborhoodSearchService,
    s3Storage as unknown as S3StorageService,
  );
  return { service, repository, s3Storage };
}

describe('GuardianApplicationService.removeAllByUser', () => {
  const KEYS = [`${EVIDENCE_PREFIX}a1.webp`, `${EVIDENCE_PREFIX}b2.webp`];

  it('신청 행을 같은 tx에서 지우고, 커밋된 뒤에만 제출 키 삭제와 증빙 폴더 정리를 해요', async () => {
    const { service, repository, s3Storage } = buildRemoveService({
      applicationIds: [3, 7],
      imageKeys: KEYS,
    });

    await service.removeAllByUser(tx, USER_ID);

    expect(repository.findApplicationIdsByUser).toHaveBeenCalledWith(tx, USER_ID);
    expect(repository.findApplicationImageKeys).toHaveBeenCalledWith(tx, [3, 7]);
    expect(repository.deleteApplications).toHaveBeenCalledWith(tx, [3, 7]);
    // 키는 행을 지우기 전에 읽어야 해요.
    expect(repository.findApplicationImageKeys.mock.invocationCallOrder[0]).toBeLessThan(
      repository.deleteApplications.mock.invocationCallOrder[0],
    );
    // 커밋 전에는 파일을 지우지 않아요.
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(s3Storage.deleteByPrefix).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0].tx).toBe(tx);

    await runScheduled();
    expect(s3Storage.deleteObjects).toHaveBeenCalledTimes(1);
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', KEYS);
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledTimes(1);
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledWith('private', EVIDENCE_PREFIX);
  });

  it('롤백되면(예약된 일이 실행되지 않으면) 파일을 지우지 않아요', async () => {
    const { service, s3Storage } = buildRemoveService({ applicationIds: [3], imageKeys: KEYS });

    await service.removeAllByUser(tx, USER_ID);

    // runScheduled()를 부르지 않음 = 커밋되지 않음
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(s3Storage.deleteByPrefix).not.toHaveBeenCalled();
  });

  it('신청이 없어도 커밋 뒤에 증빙 폴더는 정리해요(올리기만 하고 신청하지 않은 사진)', async () => {
    const { service, repository, s3Storage } = buildRemoveService({
      applicationIds: [],
      imageKeys: [],
    });

    await service.removeAllByUser(tx, USER_ID);

    expect(repository.findApplicationImageKeys).not.toHaveBeenCalled();
    expect(repository.deleteApplications).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(1);
    expect(s3Storage.deleteByPrefix).not.toHaveBeenCalled();

    await runScheduled();
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledWith('private', EVIDENCE_PREFIX);
  });

  it('파일 삭제가 일부 실패해도 오류를 던지지 않아요(탈퇴는 이미 커밋됨)', async () => {
    const { service, s3Storage } = buildRemoveService({
      applicationIds: [3],
      imageKeys: KEYS,
      failedKeys: [KEYS[1]],
      prefixFailedKeys: [KEYS[0]],
    });

    await service.removeAllByUser(tx, USER_ID);
    await expect(runScheduled()).resolves.toBeUndefined();
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', KEYS);
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledWith('private', EVIDENCE_PREFIX);
  });

  it('제출 키 삭제가 오류를 던져도 폴더 정리는 해요', async () => {
    const { service, s3Storage } = buildRemoveService({ applicationIds: [3], imageKeys: KEYS });
    s3Storage.deleteObjects.mockRejectedValueOnce(new Error('S3 down'));

    await service.removeAllByUser(tx, USER_ID);
    await expect(runScheduled()).resolves.toBeUndefined();
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledWith('private', EVIDENCE_PREFIX);
  });

  it('폴더 정리가 오류를 던져도(목록 권한 없음 등) 제출 키는 지우고 오류를 밖으로 던지지 않아요', async () => {
    const { service, s3Storage } = buildRemoveService({ applicationIds: [3], imageKeys: KEYS });
    s3Storage.deleteByPrefix.mockRejectedValueOnce(new Error('AccessDenied: s3:ListBucket'));

    await service.removeAllByUser(tx, USER_ID);
    await expect(runScheduled()).resolves.toBeUndefined();
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', KEYS);
  });
});
