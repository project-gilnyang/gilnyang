// 담당 E · MY14·MY15 수호집사 초대 코드 (정책 05 §6.8)
import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { expect, it, vi } from 'vitest';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { GuardianGuard } from '../common/guards/guardian.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { InviteCodesController } from './invite-codes.controller.js';

it('내 초대 코드 두 API 모두 M·A·G·S 순서로 검사한다', () => {
  expect(Reflect.getMetadata(PATH_METADATA, InviteCodesController)).toBe('me/invite-codes');
  expect(Reflect.getMetadata(GUARDS_METADATA, InviteCodesController)).toEqual([
    MaintenanceGuard,
    AuthGuard,
    GuardianGuard,
    SuspendedUserGuard,
  ]);
});
it('집사가 직접 접근하면 GuardianGuard가 403으로 거부한다', () => {
  const context = {
    switchToHttp: () => ({
      getRequest: () => ({ user: { id: 1, role: 'BUTLER', status: 'ACTIVE' } }),
    }),
  } as ExecutionContext;
  expect(() => new GuardianGuard().canActivate(context)).toThrow(ForbiddenException);
});
it('인증된 사용자의 ID만 넘긴다', () => {
  const service = { list: vi.fn(), issue: vi.fn() };
  const controller = new InviteCodesController(service as never);
  const user = { id: 41, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' } as const;
  controller.list(user);
  controller.issue(user);
  expect(service.list).toHaveBeenCalledWith(41);
  expect(service.issue).toHaveBeenCalledWith(41);
});
