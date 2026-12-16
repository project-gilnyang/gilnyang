// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 인증
// 📍 이 파일: apps/server/src/common/guards/admin-auth.guard.ts
// 🔨 상태: 틀 작성(2026-12-16) — 진짜 검사는 미구현.
// 🔗 협력 및 연결 — auth.guard.ts, guardian.guard.ts, maintenance.guard.ts, optional-auth.guard.ts, suspended-user.guard.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { isStubAllowed } from './dev-user.js';
import { AuthRequest } from '../decorators/req-user.decorator.js';

//AdminAuthGuard: 운영자인지 확인해 request.admin에 담고, 아니면 401
@Injectable()
export class AdminAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!isStubAllowed()) {
      throw new UnauthorizedException();
    }
    context.switchToHttp().getRequest<AuthRequest>().admin = { id: 1 };
    return true;
  }
}
