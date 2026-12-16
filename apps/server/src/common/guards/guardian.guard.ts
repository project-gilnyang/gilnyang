// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 수호집사 권한
// 📍 이 파일: apps/server/src/common/guards/guardian.guard.ts
// 🔨 상태: 작성(2026-12-16) — AuthGuard가 담은 값으로 판단. AuthGuard의 진짜 검사는 미구현.
// 🔗 협력 및 연결 — admin-auth.guard.ts, auth.guard.ts, maintenance.guard.ts, optional-auth.guard.ts, suspended-user.guard.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthRequest } from '../decorators/req-user.decorator.js';

//CanActivate: nest에서 정해둔 가드의 양식 (인터페이스), 반환값은 true false
//UseGuards()가 붙어 있으면 nest가 canActivate를 호출해 true면 컨트롤러를 실행
//GuardianGuard: 수호집사(GUARDIAN_BUTLER)만 통과시키고, 아니면 403 (AuthGuard 뒤에 사용)
@Injectable()
export class GuardianGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<AuthRequest>();

    //요청에 유저가 없는 경우
    if (!user) {
      throw new UnauthorizedException();
    }

    if (user.role !== 'GUARDIAN_BUTLER') {
      throw new ForbiddenException();
    }
    return true;
  }
}
