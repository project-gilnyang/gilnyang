// 담당 E · 포트를 열지 않고 전역 검증 파이프와 컨트롤러 계약을 확인한다.
import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA, HTTP_CODE_METADATA } from '@nestjs/common/constants.js';
import { describe, expect, it, vi } from 'vitest';
import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { GetAdminGuardianApplicationsQueryDto } from './dto/get-guardian-applications.dto.js';
import { parseApplicationId } from './guardian-application-id.js';
import { AdminGuardianApplicationsController } from './guardian-applications.controller.js';

import { nicknamePattern } from './guardian-applications.repository.js';
describe('A2 요청', () => {
  const pipe = createValidationPipe();
  const validate = (value: unknown) =>
    pipe.transform(value, { type: 'query', metatype: GetAdminGuardianApplicationsQueryDto });
  it('페이지를 생략하거나 양의 정수를 보낼 수 있다', async () => {
    await expect(validate({})).resolves.toEqual({});
    await expect(validate({ page: '2' })).resolves.toEqual({ page: 2 });
  });
  it.each([
    { page: '0' },
    { page: '-1' },
    { page: '2.5' },
    { page: 'abc' },
    { page: '9007199254740992' },
    { limit: '1' },
    { status: 'BAD' },
    { status: ['ALL', 'PENDING'] },
    { q: '가'.repeat(41) },
    { q: ['abc'] },
  ])('잘못된 페이지나 추가 필드 #%#은 400', async (input) => {
    await expect(validate(input)).rejects.toBeInstanceOf(BadRequestException);
  });
  it.each(['ALL', 'PENDING', 'APPROVED', 'REJECTED'])(
    '상태 %s와 공백을 제외한 40자 검색어를 받는다',
    async (status) => {
      const q = '👨‍👩‍👧'.repeat(40);
      expect(await validate({ status, q: ' ' + q + ' ' })).toEqual({ status, q });
    },
  );
  it('닉네임 검색에서 와일드카드와 역슬래시를 문자 그대로 찾는다', () => {
    expect(nicknamePattern('a%_\\')).toBe('%a\\%\\_\\\\%');
  });
  it.each(['0', '-1', '1.5', 'xyz', '2147483648'])('유효하지 않은 신청 ID %s는 404', (id) => {
    expect(() => parseApplicationId(id)).toThrow(NotFoundException);
  });
  it('어드민 인증 가드만 사용한다', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminGuardianApplicationsController)).toEqual([
      AdminAuthGuard,
    ]);
  });
  it.each(['approve', 'reject'] as const)(
    '%s는 인증된 운영자 ID만 전달하고 204로 응답한다',
    async (action) => {
      const review = vi.fn().mockResolvedValue(undefined);
      const controller = new AdminGuardianApplicationsController({ [action]: review } as never);
      expect(Reflect.getMetadata(HTTP_CODE_METADATA, controller[action])).toBe(204);
      expect(() => controller[action]('1', {} as AuthRequest)).toThrow(UnauthorizedException);
      expect(review).not.toHaveBeenCalled();
      await controller[action]('2147483647', { admin: { id: 7 } } as AuthRequest);
      expect(review).toHaveBeenCalledWith(2147483647, 7);
    },
  );
});
