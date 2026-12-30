// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/auth/auth.module.ts
// 🔨 상태: 구현. WebPushModule import 추가(2026-12-30, 로그아웃 때 웹 푸시 구독 삭제)
// 🔗 협력 및 연결 — auth.controller.ts, auth.repository.ts, auth.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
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

import { Global, Module } from '@nestjs/common';
import { TokenService } from './token.service.js';
import { JwtModule } from '@nestjs/jwt';
import { CookieService } from './cookie.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthRepository } from './auth.repository.js';
import { KakaoClient } from './oauth/kakao.client.js';
import { NaverClient } from './oauth/naver.client.js';
import { OAuthStateService } from './oauth/oauth-state.service.js';
import { OAuthLoginService } from './oauth/oauth-login.service.js';
import { OAuthService } from './oauth/oauth.service.js';
import { OAuthController } from './oauth/oauth.controller.js';
import { WebPushModule } from '../web-push/web-push.module.js';

// @Global: 가드(AuthGuard 등)가 TokenService·CookieService를 쓰기 때문이에요. 가드는 "가드를 붙인 컨트롤러의 모듈" 안에서
// 만들어져서, 전역이 아니면 cats·uploads 같은 모든 모듈이 `imports: [AuthModule]`을 넣어야 해요(PrismaModule과 같은 이유).
@Global()
@Module({
  imports: [JwtModule.register({}), WebPushModule],
  controllers: [AuthController, OAuthController],
  providers: [
    TokenService,
    CookieService,
    AuthService,
    AuthRepository,
    NaverClient,
    KakaoClient,
    OAuthStateService,
    OAuthLoginService,
    OAuthService,
  ],
  exports: [TokenService, CookieService],
})
export class AuthModule {}
