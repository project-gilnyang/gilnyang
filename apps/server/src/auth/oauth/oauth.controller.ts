// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 소셜 로그인 HTTP 진입점 (6단계)
// 📍 이 파일: apps/server/src/auth/oauth/oauth.controller.ts
// 🔗 협력 및 연결 — oauth.service.ts. 서비스를 부르고 결과 주소로 이동(redirect)시키기만 해요.
// 📚 근거 — 01 §6.2. 중프 social-auth.controller.js 와 같은 방식(B 방식: 서버가 콜백을 처리).
//
//   GET /api/v1/auth/oauth/:provider/login?returnTo=…   로그인 버튼이 이동하는 주소 → 네이버·카카오 로그인 화면으로 이동(302)
//   GET /api/v1/auth/oauth/:provider/callback           소셜 서비스가 사용자를 되돌려 보내는 주소(콘솔에 등록한 Callback URL) → 앱 화면으로 이동(302)
//
// 둘 다 axios로 부르는 API가 아니라 브라우저 주소 이동이라 Swagger·orval(생성 훅)에서는 뺐어요(@ApiExcludeEndpoint).
// 가드는 붙이지 않았어요(사용자 결정): 점검 중 503 JSON은 이동 중인 브라우저 화면에 그대로 떠서 쓸모가 없고,
//   로그인 뒤 다른 API가 503을 받으면 ㊽-1이 떠요. 정책 01 §3.2의 "가드 M"과 다른 점이라 정책 미개정으로 기록해요.
// 쿼리를 DTO로 받지 않아요: 네이버·카카오가 code·state 말고도 error_description 등을 붙여 보내는데,
//   전역 검증 파이프(forbidNonWhitelisted)가 모르는 쿼리를 400으로 막기 때문이에요. 값 검사는 서비스가 해요.
// ══════════════════════════════════════════════════════════════

import { Controller, Get, Param, Query, Req, Res } from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { OAuthService } from './oauth.service.js';

@Controller('auth/oauth')
export class OAuthController {
  constructor(private readonly oauthService: OAuthService) {}

  @ApiExcludeEndpoint()
  @Get(':provider/login')
  login(
    @Param('provider') provider: string,
    @Query('returnTo') returnTo: unknown,
    @Res() res: Response,
  ): void {
    const authorizeUrl = this.oauthService.startLogin({ provider, returnTo, res });
    res.redirect(authorizeUrl);
  }

  @ApiExcludeEndpoint()
  @Get(':provider/callback')
  async callback(
    @Param('provider') provider: string,
    @Query('code') code: unknown,
    @Query('state') state: unknown,
    @Query('error') error: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const redirectTo = await this.oauthService.handleCallback({
      provider,
      query: { code, state, error },
      req,
      res,
    });
    res.redirect(redirectTo);
  }
}
