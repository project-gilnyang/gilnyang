// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 회원 탈퇴 HTTP 진입점
// 📍 이 파일: apps/server/src/withdrawal/withdrawal.controller.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — withdrawal.service.ts, auth/cookie.service.ts
// 📚 근거 — 01 §6.7, 06 #4 (DELETE /users/me, 가드 M·A·S)
//
// 주소는 /users/me지만 UsersModule이 아니라 탈퇴 전용 module에 둬요(B·C·D·E를 import하면 순환 위험, 00 §6.5).
// 성공하면 204 본문 없음 + 쿠키 2개 삭제(응답 형태는 정책에 없어 로그아웃과 같게 정했어요, 정책 미개정).
// ══════════════════════════════════════════════════════════════

import { Controller, Delete, HttpCode, Res, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CookieService } from '../auth/cookie.service.js';
import { type RequestUser, ReqUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { USER_COOKIE_AUTH } from '../common/swagger/swagger.js';
import { WithdrawalService } from './withdrawal.service.js';

@ApiTags('users')
@Controller('users')
export class WithdrawalController {
  constructor(
    private readonly withdrawalService: WithdrawalService,
    private readonly cookieService: CookieService,
  ) {}

  @Delete('me')
  @HttpCode(204)
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH)
  @ApiOperation({ summary: '회원 탈퇴 (익명화 · 14일 재가입 차단 · 내 데이터 정리)' })
  @ApiNoContentResponse({ description: '탈퇴 성공. 본문 없음, 쿠키 2개 삭제' })
  async withdraw(
    @ReqUser() user: RequestUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.withdrawalService.withdraw(user.id);
    // 탈퇴가 커밋된 뒤에만 쿠키를 지워요(실패하면 쿠키는 그대로).
    this.cookieService.clearUserCookies(res);
  }
}
