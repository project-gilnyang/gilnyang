// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/auth/auth.controller.ts
// 🔨 상태: 구현(refresh·logout 2026-12-21), logout이 선택 endpoint를 받아 웹 푸시 구독 삭제(2026-12-30)
// 🔗 협력 및 연결 — auth.module.ts, auth.repository.ts, auth.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 쿠키 httpOnly; access 30분, refresh 14일·최대 90일. 토큰에는 ID만. 우회 로그인은 운영에서 비활성화.
// POST /api/v1/auth/oauth/:provider | 가드 M | 카카오 · 네이버 로그인/가입. 14일 재가입 차단 `⓪-2`, 정지 `403`, 신규 자동 닉네임, `returnTo`(위저드 Step 0만)
// POST /api/v1/auth/refresh | 가드 M | refresh 쿠키 → 서명 · 90일 상한 · `status = ACTIVE` 확인 → 새 쿠키 2개. 정지면 `403 USER_SUSPENDED`(쿠키 유지), 그 밖의 실패 `401` + 쿠키 삭제
// POST /api/v1/auth/logout | 가드 M, A | 쿠키 2개 삭제 + 이 브라우저 웹 푸시 구독 삭제
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import { Body, Controller, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBody, ApiCookieAuth, ApiNoContentResponse, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { USER_COOKIE_AUTH } from '../common/swagger/swagger.js';
import { type RequestUser, ReqUser } from '../common/decorators/req-user.decorator.js';
import { PostAuthLogoutRequest } from './dto/post-auth-logout.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  //POST: refresh
  @ApiOperation({ summary: '토큰 갱신 (refresh 쿠키로 새 쿠키 2개 발급)' })
  @ApiNoContentResponse({ description: '갱신 성공 시 본문없음, 새 쿠키 발급' })
  @Post('refresh')
  @HttpCode(204)
  @UseGuards(MaintenanceGuard)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    return this.authService.refresh(req, res);
  }

  //POST: logout
  @ApiOperation({ summary: '로그아웃 (쿠키 2개 삭제)' })
  @ApiNoContentResponse({ description: '로그아웃 성공 시 본문 없음' })
  @ApiCookieAuth(USER_COOKIE_AUTH)
  @Post('logout')
  @HttpCode(204)
  @UseGuards(MaintenanceGuard, AuthGuard)
  @ApiBody({ type: PostAuthLogoutRequest, required: false })
  // body는 선택이에요({ endpoint? }). 정지 사용자도 로그아웃할 수 있어서 가드는 M, A예요.
  async logout(
    @ReqUser() user: RequestUser,
    @Res({ passthrough: true }) res: Response,
    @Body() dto: PostAuthLogoutRequest,
  ): Promise<void> {
    return this.authService.logout(res, user.id, dto.endpoint);
  }
}
