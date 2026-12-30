// ══════════════════════════════════════════════════════════════
// 👤 담당: A — UsersService 단위 테스트
// 📍 이 파일: apps/server/src/users/users.service.test.ts
// 🔨 상태: getMe(2026-12-19, 정책 01 §8.3) · 계약 함수 5개(2026-12-20, 정책 01 §9.1) 단위 테스트.
// ══════════════════════════════════════════════════════════════
//
// DB·S3 없이 서비스의 "판단"만 시험해요. 리포지토리와 ImageUrlService는 가짜(vi.fn)로 바꿔 끼워요.
// 실제 DB 쿼리(findById·findLatestApplication·UPDATE 5종)와 CHECK(0..3) 제약은 이 테스트로 확인되지 않아요.

import { ConflictException, NotFoundException } from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { describe, expect, it, vi } from 'vitest';

import type { ImageUrlService } from '../uploads/image-url.service.js';
import type { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

const USER_ID = 42;
const IMAGE_KEY = 'profiles/42/abc.webp';
const SIGNED_URL = 'https://example.com/signed?sig=abc';

// 리포지토리가 돌려주는 User 한 줄. 필요한 칸만 채우고 시험마다 덮어써요.
function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: USER_ID,
    nickname: '졸린고등어',
    provider: 'KAKAO',
    role: 'BUTLER',
    status: 'ACTIVE',
    profileImageUrl: null,
    pushEnabled: true,
    ...overrides,
  };
}

// 승급 신청 한 줄. 응답에 없어야 하는 칸(intro 등)도 일부러 채워 둬요.
// 2026-12-01 01:00 UTC = 한국 시간 2026-12-01 10:00
function makeApplication(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    userId: USER_ID,
    intro: '동네 고양이를 돌봐요',
    status: 'PENDING',
    createdAt: new Date('2026-12-01T01:00:00Z'),
    reviewedAt: null,
    reviewedByAdminId: null,
    ...overrides,
  };
}

/** 조회 결과를 정해 둔 가짜 리포지토리·ImageUrlService와, 그걸 넣은 서비스를 만들어요. */
function setup(params: { user?: unknown; application?: unknown } = {}) {
  const repository = {
    findById: vi.fn().mockResolvedValue(params.user === undefined ? makeUser() : params.user),
    findLatestApplication: vi.fn().mockResolvedValue(params.application ?? null),
  };
  const imageUrlService = { sign: vi.fn().mockResolvedValue(SIGNED_URL) };
  const service = new UsersService(
    repository as unknown as UsersRepository,
    imageUrlService as unknown as ImageUrlService,
  );
  return { service, repository, imageUrlService };
}

describe('UsersService.getMe', () => {
  it('사용자 id로 사용자와 최근 승급 신청을 조회해요', async () => {
    const { service, repository } = setup();

    await service.getMe(USER_ID);

    expect(repository.findById).toHaveBeenCalledWith(USER_ID);
    expect(repository.findLatestApplication).toHaveBeenCalledWith(USER_ID);
  });

  it('사용자가 없으면 404를 던지고 이미지·신청은 조회하지 않아요', async () => {
    const { service, repository, imageUrlService } = setup({ user: null });

    await expect(service.getMe(USER_ID)).rejects.toBeInstanceOf(NotFoundException);

    expect(imageUrlService.sign).not.toHaveBeenCalled();
    expect(repository.findLatestApplication).not.toHaveBeenCalled();
  });

  it('사진이 없으면 profileImageUrl은 null이고 서명 URL을 만들지 않아요', async () => {
    const { service, imageUrlService } = setup({ user: makeUser({ profileImageUrl: null }) });

    const result = await service.getMe(USER_ID);

    expect(result.profileImageUrl).toBeNull();
    expect(imageUrlService.sign).not.toHaveBeenCalled();
  });

  it('사진이 있으면 S3 키를 서명 URL로 바꿔 내려줘요', async () => {
    const { service, imageUrlService } = setup({ user: makeUser({ profileImageUrl: IMAGE_KEY }) });

    const result = await service.getMe(USER_ID);

    expect(imageUrlService.sign).toHaveBeenCalledWith(IMAGE_KEY);
    expect(result.profileImageUrl).toBe(SIGNED_URL);
  });

  it('승급 신청이 없으면 latestApplication은 null이에요', async () => {
    const { service } = setup({ application: null });

    const result = await service.getMe(USER_ID);

    expect(result.latestApplication).toBeNull();
  });

  it('승급 신청이 있으면 status와 한국 시간 createdAt(+09:00)만 내려줘요', async () => {
    const { service } = setup({ application: makeApplication({ status: 'REJECTED' }) });

    const result = await service.getMe(USER_ID);

    expect(result.latestApplication).toEqual({
      status: 'REJECTED',
      createdAt: '2026-12-01T10:00:00+09:00',
    });
  });

  it('사용자 칸(id·nickname·provider·role·status)은 DB 값 그대로 내려줘요', async () => {
    const { service } = setup({
      user: makeUser({ role: 'GUARDIAN_BUTLER', status: 'SUSPENDED' }),
    });

    const result = await service.getMe(USER_ID);

    expect(result).toMatchObject({
      id: USER_ID,
      nickname: '졸린고등어',
      provider: 'KAKAO',
      role: 'GUARDIAN_BUTLER',
      status: 'SUSPENDED',
    });
  });

  it('pushEnabled는 DB의 push_enabled 값 그대로 내려줘요(true·false 모두)', async () => {
    const on = await setup({ user: makeUser({ pushEnabled: true }) }).service.getMe(USER_ID);
    const off = await setup({ user: makeUser({ pushEnabled: false }) }).service.getMe(USER_ID);

    expect(on.pushEnabled).toBe(true);
    expect(off.pushEnabled).toBe(false);
  });

  it('nickname·provider가 null이면 빈 문자열로 맞춰요', async () => {
    const { service } = setup({ user: makeUser({ nickname: null, provider: null }) });

    const result = await service.getMe(USER_ID);

    expect(result.nickname).toBe('');
    expect(result.provider).toBe('');
  });
});

// ── 계약 함수 5개 (다른 담당이 부르는 함수) ─────────────────────────────

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<UsersService['promote']>[0];
const tx = {} as Tx;

/** 계약 함수용 가짜 리포지토리를 만들어요. 시험마다 필요한 함수의 결과만 덮어써요. */
function setupContract(overrides: Record<string, unknown> = {}) {
  const repository = {
    promote: vi.fn(),
    increaseNextCatalogNo: vi.fn(),
    incrementInviteIssued: vi.fn(),
    suspend: vi.fn(),
    unsuspend: vi.fn(),
    findByIdInTx: vi.fn(),
    ...overrides,
  };
  const service = new UsersService(
    repository as unknown as UsersRepository,
    {} as unknown as ImageUrlService,
  );
  return { service, repository };
}

describe('UsersService.promote', () => {
  it('같은 tx·사용자 id·승급 방법으로 리포지토리에 맡겨요', async () => {
    const { service, repository } = setupContract({ promote: vi.fn().mockResolvedValue(1) });

    await service.promote(tx, USER_ID, 'INVITE_CODE');

    expect(repository.promote).toHaveBeenCalledWith(tx, USER_ID, 'INVITE_CODE');
  });

  it('1행이 바뀌면 true를 돌려줘요', async () => {
    const { service } = setupContract({ promote: vi.fn().mockResolvedValue(1) });

    await expect(service.promote(tx, USER_ID, 'EVIDENCE')).resolves.toBe(true);
  });

  it('0행이면(이미 수호집사거나 없는 사용자) 오류 없이 false를 돌려줘요', async () => {
    const { service } = setupContract({ promote: vi.fn().mockResolvedValue(0) });

    await expect(service.promote(tx, USER_ID, 'INVITE_CODE')).resolves.toBe(false);
  });
});

describe('UsersService.nextCatalogNo', () => {
  it('UPDATE 뒤 값에서 1을 빼 발급된 번호를 돌려줘요', async () => {
    const { service, repository } = setupContract({
      increaseNextCatalogNo: vi.fn().mockResolvedValue([{ nextCatalogNo: 6 }]),
    });

    const issued = await service.nextCatalogNo(tx, USER_ID);

    expect(repository.increaseNextCatalogNo).toHaveBeenCalledWith(tx, USER_ID);
    expect(issued).toBe(5);
  });

  it('첫 등록(UPDATE 뒤 2)이면 1번을 발급해요', async () => {
    const { service } = setupContract({
      increaseNextCatalogNo: vi.fn().mockResolvedValue([{ nextCatalogNo: 2 }]),
    });

    await expect(service.nextCatalogNo(tx, USER_ID)).resolves.toBe(1);
  });

  it('사용자가 없으면(바뀐 행이 없으면) 404를 던져요', async () => {
    const { service } = setupContract({
      increaseNextCatalogNo: vi.fn().mockResolvedValue([]),
    });

    await expect(service.nextCatalogNo(tx, USER_ID)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('UsersService.incrementInviteIssued', () => {
  it('올린 뒤의 발급 수를 그대로 돌려줘요(1을 빼지 않아요)', async () => {
    const { service, repository } = setupContract({
      incrementInviteIssued: vi.fn().mockResolvedValue([{ inviteCodeIssuedCount: 2 }]),
    });

    const count = await service.incrementInviteIssued(tx, USER_ID);

    expect(repository.incrementInviteIssued).toHaveBeenCalledWith(tx, USER_ID);
    expect(count).toBe(2);
  });

  it('사용자가 없으면 404를 던져요', async () => {
    const { service } = setupContract({
      incrementInviteIssued: vi.fn().mockResolvedValue([]),
    });

    await expect(service.incrementInviteIssued(tx, USER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('DB 제약 오류(4번째 발급)는 삼키지 않고 그대로 던져요 — E가 INVITE_LIMIT_REACHED로 바꿔요', async () => {
    const dbError = new Error('check constraint users_invite_code_issued_count_range');
    const { service } = setupContract({
      incrementInviteIssued: vi.fn().mockRejectedValue(dbError),
    });

    await expect(service.incrementInviteIssued(tx, USER_ID)).rejects.toBe(dbError);
  });
});

// suspend·unsuspend는 같은 모양이라 함께 시험해요.
describe.each(['suspend', 'unsuspend'] as const)('UsersService.%s', (method) => {
  it('같은 tx·사용자 id로 리포지토리에 맡겨요', async () => {
    const { service, repository } = setupContract({ [method]: vi.fn().mockResolvedValue(1) });

    await service[method](tx, USER_ID);

    expect(repository[method]).toHaveBeenCalledWith(tx, USER_ID);
  });

  it('1행이 바뀌면 이유를 다시 조회하지 않고 끝나요', async () => {
    const { service, repository } = setupContract({ [method]: vi.fn().mockResolvedValue(1) });

    await expect(service[method](tx, USER_ID)).resolves.toBeUndefined();

    expect(repository.findByIdInTx).not.toHaveBeenCalled();
  });

  it('0행인데 사용자가 없으면 404를 던져요', async () => {
    const { service, repository } = setupContract({
      [method]: vi.fn().mockResolvedValue(0),
      findByIdInTx: vi.fn().mockResolvedValue(null),
    });

    await expect(service[method](tx, USER_ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.findByIdInTx).toHaveBeenCalledWith(tx, USER_ID);
  });

  it('0행인데 이미 탈퇴한 사용자면 409 ALREADY_WITHDRAWN을 던져요', async () => {
    const { service } = setupContract({
      [method]: vi.fn().mockResolvedValue(0),
      findByIdInTx: vi.fn().mockResolvedValue({ id: USER_ID, status: 'WITHDRAWN' }),
    });

    const promise = service[method](tx, USER_ID);

    await expect(promise).rejects.toBeInstanceOf(ConflictException);
    await expect(promise).rejects.toMatchObject({
      response: { code: ERROR_CODE.ALREADY_WITHDRAWN },
    });
  });

  it('0행인데 이미 원하는 상태(정지는 SUSPENDED, 해제는 ACTIVE)면 오류 없이 끝나요', async () => {
    const alreadyStatus = method === 'suspend' ? 'SUSPENDED' : 'ACTIVE';
    const { service } = setupContract({
      [method]: vi.fn().mockResolvedValue(0),
      findByIdInTx: vi.fn().mockResolvedValue({ id: USER_ID, status: alreadyStatus }),
    });

    await expect(service[method](tx, USER_ID)).resolves.toBeUndefined();
  });
});
