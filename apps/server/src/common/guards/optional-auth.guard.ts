// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 로그인 선택 (비로그인도 통과)
// 📍 이 파일: apps/server/src/common/guards/optional-auth.guard.ts
// 🔨 상태: 구현(2026-12-20) — 진짜 쿠키 검사. 개발용 헤더(`x-dev-user-id`)는 지웠어요.
// 🔗 협력 및 연결 — find-request-user.ts(실제 검사), auth.guard.ts(필수 로그인 버전).
// 📚 근거 — 01 §3.2(optionalAuth), 06 §1.2(가드 약어 oA).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일 (약어 oA)
//    비로그인 사용자도 볼 수 있는 화면(예: 고양이 상세)용 가드예요.
//
//      쿠키 없음·위조·만료·없는 사용자·탈퇴한 사용자  → 로그인 안 한 것으로 보고 통과 (request.user 없음)
//      정상 사용자                                    → request.user에 담고 통과
//      정지(SUSPENDED) 사용자                         → 403 USER_SUSPENDED
//
//    왜 비로그인은 401이 아니라 통과인가요? 로그인하지 않아도 볼 수 있는 화면이라서요. 컨트롤러는
//    `@ReqUser()`가 비어 있는지(undefined)로 "로그인했는지"를 알 수 있어요.
//
//    왜 정지 사용자는 막나요? 정지된 사용자는 공개 화면에서도 정지 안내 화면(㊽-2)으로 보내는 게 정책이에요(01 §3.2).

import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { CookieService } from '../../auth/cookie.service.js';
import { TokenService } from '../../auth/token.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthRequest } from '../decorators/req-user.decorator.js';
import { findRequestUser } from './find-request-user.js';

@Injectable()
export class OptionalAuthGuard implements CanActivate {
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
      return true;
    }

    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException({ code: ERROR_CODE.USER_SUSPENDED });
    }

    request.user = user;
    return true;
  }
}
