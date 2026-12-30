// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/admin/auth/auth.controller.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — auth.service.ts, auth.module.ts, common/guards/admin-auth.guard.ts.
// 📚 근거 — 01 §7.1(`A1`), 06 §8.2.
// ══════════════════════════════════════════════════════════════
//
// POST /api/admin/v1/auth/login  | 가드 요청 제한(IP당 1분 5회) | 로그인 (`이메일 또는 비밀번호가 맞지 않아요.`)
// POST /api/admin/v1/auth/logout | 가드 Adm                     | 로그아웃 (쿠키 삭제, 204)
// GET  /api/admin/v1/auth/me     | 가드 Adm                     | 사이드바 `Account` 이메일
//
// 점검 중에도 어드민은 동작해요(01 §7). 그래서 MaintenanceGuard는 붙이지 않아요.
// 요청 제한(Throttler)은 로그인에만 걸어요. 다른 API는 영향이 없어요.
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { ADMIN_COOKIE_AUTH } from '../../common/swagger/swagger.js';
import { AdminAuthService } from './auth.service.js';
import { GetAdminMeResponseDto } from './dto/get-auth-me.dto.js';
import { PostAdminLoginDto, PostAdminLoginResponseDto } from './dto/post-auth-login.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

  @ApiOperation({ summary: '어드민 로그인 (성공하면 어드민 쿠키 8시간, IP당 1분 5회 제한)' })
  @ApiOkResponse({ type: PostAdminLoginResponseDto })
  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  login(@Body() dto: PostAdminLoginDto, @Res({ passthrough: true }) res: Response) {
    return this.authService.login(dto, res);
  }

  @ApiOperation({ summary: '어드민 로그아웃 (어드민 쿠키 삭제)' })
  @ApiNoContentResponse({ description: '로그아웃 성공 시 본문 없음' })
  @ApiCookieAuth(ADMIN_COOKIE_AUTH)
  @Post('logout')
  @HttpCode(204)
  @UseGuards(AdminAuthGuard)
  logout(@Res({ passthrough: true }) res: Response): void {
    this.authService.logout(res);
  }

  @ApiOperation({ summary: '로그인한 운영자 이메일 조회 (사이드바 Account)' })
  @ApiOkResponse({ type: GetAdminMeResponseDto })
  @ApiCookieAuth(ADMIN_COOKIE_AUTH)
  @Get('me')
  @UseGuards(AdminAuthGuard)
  getMe(@Req() req: AuthRequest) {
    // AdminAuthGuard가 request.admin을 채워 줘요. 비어 있으면 가드 없이 불린 것이라 401로 막아요.
    if (!req.admin) {
      throw new UnauthorizedException();
    }
    return this.authService.getMe(req.admin.id);
  }
}
