// 담당 E · A7 운영자 초대 코드
import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA, HTTP_CODE_METADATA } from '@nestjs/common/constants.js';
import { describe, expect, it, vi } from 'vitest';
import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { GetAdminInviteCodesQueryDto } from './dto/get-invite-codes.dto.js';
import { PostAdminInviteCodesBatchDto } from './dto/post-invite-codes-batch.dto.js';
import { parseInviteCodeId } from './invite-code-id.js';
import { AdminInviteCodesController } from './invite-codes.controller.js';

describe('A7 요청', () => {
  const pipe = createValidationPipe();
  const query = (input: unknown) =>
    pipe.transform(input, { type: 'query', metatype: GetAdminInviteCodesQueryDto });
  const batch = (input: unknown) =>
    pipe.transform(input, { type: 'body', metatype: PostAdminInviteCodesBatchDto });
  it('기본 목록과 필터·검색', async () => {
    await expect(query({})).resolves.toEqual({});
    await expect(query({ page: '2', status: 'REVOKED', q: '  %_  ' })).resolves.toEqual({
      page: 2,
      status: 'REVOKED',
      q: '%_',
    });
  });
  it.each([
    { page: '0' },
    { page: '1.5' },
    { page: '9007199254740992' },
    { limit: '100' },
    { status: 'ALL' },
    { q: 'a'.repeat(41) },
  ])('잘못된 목록 조건 #%#', async (input) => {
    await expect(query(input)).rejects.toBeInstanceOf(BadRequestException);
  });
  it.each([1, 10])('발급 %i개와 복합 이모지 30자 허용', async (count) => {
    const input = { count, memo: '👨‍👩‍👧'.repeat(30) };
    await expect(batch(input)).resolves.toEqual(input);
    await expect(batch({ count })).resolves.toEqual({ count });
  });
  it.each([
    {},
    { count: 0 },
    { count: 11 },
    { count: 2.5 },
    { count: '1' },
    { count: 1, adminId: 3 },
    { count: 1, memo: null },
    { count: 1, memo: 1 },
    { count: 1, memo: '🐱'.repeat(31) },
    { count: 1, memo: ' '.repeat(31) },
  ])('잘못된 발급 요청 #%#', async (input) => {
    await expect(batch(input)).rejects.toBeInstanceOf(BadRequestException);
  });
  it.each(['0', '-2', '1.1', 'abc', '2147483648'])('잘못된 ID %s', (id) =>
    expect(() => parseInviteCodeId(id)).toThrow(NotFoundException),
  );
  it('운영자 가드와 폐기 204, 발급자 ID는 인증 정보만 사용', () => {
    const batch = vi.fn();
    const controller = new AdminInviteCodesController({ batch } as never);
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminInviteCodesController)).toEqual([
      AdminAuthGuard,
    ]);
    expect(Reflect.getMetadata(HTTP_CODE_METADATA, controller.revoke)).toBe(204);
    expect(() => controller.batch({} as AuthRequest, { count: 1 })).toThrow(UnauthorizedException);
    controller.batch({ admin: { id: 5 } } as AuthRequest, { count: 1 });
    expect(batch).toHaveBeenCalledWith(5, { count: 1 });
  });
});
