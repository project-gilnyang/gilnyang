// ══════════════════════════════════════════════════════════════
// 👤 담당: A — UsersService 단위 테스트
// 📍 이 파일: apps/server/src/users/users.service.test.ts
// 🔨 상태: getMe 단위 테스트 (2026-12-19) — 정책 01 §8.3 응답 모양 기준.
// ══════════════════════════════════════════════════════════════
//
// DB·S3 없이 서비스의 "판단"만 시험해요. 리포지토리와 ImageUrlService는 가짜(vi.fn)로 바꿔 끼워요.
// 실제 DB 쿼리(findById·findLatestApplication)는 이 테스트로 확인되지 않아요.

import { NotFoundException } from '@nestjs/common';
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

  it('nickname·provider가 null이면 빈 문자열로 맞춰요', async () => {
    const { service } = setup({ user: makeUser({ nickname: null, provider: null }) });

    const result = await service.getMe(USER_ID);

    expect(result.nickname).toBe('');
    expect(result.provider).toBe('');
  });
});
