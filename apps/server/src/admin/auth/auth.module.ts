// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/admin/auth/auth.module.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — auth.controller.ts, auth.repository.ts, auth.service.ts, app.module.ts(ADMIN_API_MODULES).
// 📚 근거 — 01 §7.1, 06 §8.2.
// ══════════════════════════════════════════════════════════════
//
// TokenService·CookieService는 사용자 AuthModule이 `@Global()`로 내보내서 imports 없이 써요.
// ThrottlerModule(요청 제한 저장소·설정)은 여기에만 둬서 다른 모듈에는 영향이 없어요.
// 로그인 컨트롤러가 `@UseGuards(ThrottlerGuard)`로 직접 쓸 때만 횟수를 세요.
import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ADMIN_LOGIN_RATE_LIMIT } from '../../common/constants/auth-constant.js';
import { AdminAuthController } from './auth.controller.js';
import { AdminAuthRepository } from './auth.repository.js';
import { AdminAuthService } from './auth.service.js';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      { ttl: ADMIN_LOGIN_RATE_LIMIT.ttlMs, limit: ADMIN_LOGIN_RATE_LIMIT.limit },
    ]),
  ],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminAuthRepository],
})
export class AdminAuthModule {}
