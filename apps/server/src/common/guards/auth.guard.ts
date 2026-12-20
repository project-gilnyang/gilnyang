// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 로그인 확인 (access 쿠키 → DB 사용자 조회)
// 📍 이 파일: apps/server/src/common/guards/auth.guard.ts
// 🔨 상태: 구현(2026-12-20) — 진짜 쿠키 검사. 개발용 헤더(`x-dev-user-id`)는 지웠어요.
// 🔗 협력 및 연결 — find-request-user.ts(실제 검사), suspended-user.guard.ts·guardian.guard.ts(이 가드 뒤에 사용),
//    auth/auth.module.ts(@Global — 이 가드가 쓰는 TokenService·CookieService 제공), decorators/req-user.decorator.ts.
// 📚 근거 — 01 §3.2(가드 5종), 06 §1.2(가드 약어 A).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일 (약어 A)
//    로그인한 사용자만 통과시키고, 아니면 401이에요. 통과하면 `request.user`에 { id, role, status }를 담아요.
//    컨트롤러에서는 `@ReqUser()`로 꺼내 써요.
//
//      쿠키 없음·위조·만료·없는 사용자·탈퇴한 사용자  → 401
//      정상 사용자(정지 포함)                          → request.user에 담고 통과
//
//    정지 사용자를 여기서 막지 않는 이유: 403 USER_SUSPENDED는 `SuspendedUserGuard`의 몫이에요.
//    API마다 "정지 사용자도 되는 API"와 "안 되는 API"가 달라서 가드를 따로 두었어요.
//
// 📌 사용법: `@UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)`처럼 순서대로 붙여요(앞에서부터 실행).
//
// 🧪 개발 중 시험하는 법: 헤더 대신 `POST /api/v1/dev/login-as`로 쿠키를 받아요(Swagger 화면 `/docs/user`에서 실행 가능).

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
import { findRequestUser } from './find-request-user.js';

//CanActivate: nest에서 정해둔 가드의 양식 (인터페이스), 반환값은 true false
//UseGuards()가 붙어 있으면 nest가 canActivate를 호출해 true면 컨트롤러를 실행
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly cookieService: CookieService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();

    const user = await findRequestUser(
      { tokenService: this.tokenService, cookieService: this.cookieService, prisma: this.prisma },
      request,
    );
    if (!user) {
      throw new UnauthorizedException();
    }

    request.user = user;
    return true;
  }
}
