// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 로그인 확인 (어드민 쿠키 → DB 운영자 조회)
// 📍 이 파일: apps/server/src/common/guards/admin-auth.guard.ts
// 🔨 상태: 구현(2026-12-20) — 진짜 쿠키 검사. 임시 통과(`admin = { id: 1 }`)는 지웠어요.
// 🔗 협력 및 연결 — auth/token.service.ts(어드민 토큰 검증), auth/cookie.service.ts(어드민 쿠키 읽기), decorators/req-user.decorator.ts.
// 📚 근거 — 01 §3.2(adminAuthGuard), §6.3(어드민 쿠키 `__Host-gn_admin_at`, access 8시간·refresh 없음).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일 (약어 Adm)
//    어드민 API(`/api/admin/v1/*`)에 붙이는 가드예요. 운영자만 통과시키고, 아니면 401이에요.
//
//      어드민 쿠키 없음·위조·만료·DB에 없는 운영자  → 401
//      정상 운영자                                  → request.admin에 { id }를 담고 통과
//
//    사용자 쿠키(`__Host-gn_at`)로는 통과하지 못해요. 서명 키가 서로 다르고 읽는 쿠키 이름도 달라서
//    사용자 토큰을 어드민 API에 보내도 검증에서 떨어져요(키가 3개로 나뉜 이유).
//    어드민은 사용자 테이블(users)이 아니라 운영자 테이블(admins)을 읽어요.
//
// 📌 사용법: `@UseGuards(AdminAuthGuard)`. 어드민 API는 점검 중에도 통과하므로 MaintenanceGuard는 붙이지 않아도 돼요.

import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CookieService } from '../../auth/cookie.service.js';
import { TokenService } from '../../auth/token.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthRequest } from '../decorators/req-user.decorator.js';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly cookieService: CookieService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();

    const token = this.cookieService.getAdminAccessToken(request);
    if (!token) {
      throw new UnauthorizedException();
    }

    const payload = this.tokenService.verifyAdminAccessToken(token);
    if (!payload) {
      throw new UnauthorizedException();
    }

    // 토큰에는 id만 있어요. 운영자가 지워졌을 수 있으니 매번 DB에서 확인해요.
    const admin = await this.prisma.db.orm.public.Admin.first({ id: payload.adminId });
    if (!admin) {
      throw new UnauthorizedException();
    }

    request.admin = { id: admin.id };
    return true;
  }
}
