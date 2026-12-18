// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 사용자 조회, ID만 토큰
// 📍 이 파일: apps/server/src/common/guards/auth.guard.ts
// 🔨 상태: 틀 작성(2026-12-16) — 진짜 검사는 미구현.
// 🔗 협력 및 연결 — admin-auth.guard.ts, guardian.guard.ts, maintenance.guard.ts, optional-auth.guard.ts, suspended-user.guard.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { DEV_USER_HEADER, isStubAllowed, resolveDevUser } from './dev-user.js';
import { AuthRequest } from '../decorators/req-user.decorator.js';
import { PrismaService } from '../../database/prisma.service.js';

//CanActivate: nest에서 정해둔 가드의 양식 (인터페이스), 반환값은 true false
//UseGuards()가 붙어 있으면 nest가 canActivate를 호출해 true면 컨트롤러를 실행
//AuthGuard: 로그인한 사용자인지 확인해 request.user에 담고, 아니면 401
//요청 헤더에서 개발용 헤더를 읽고 거기서 반환하는 값을 request.user에 넣는다
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!isStubAllowed()) {
      throw new UnauthorizedException();
    }
    const request = context.switchToHttp().getRequest<AuthRequest>();
    request.user = await resolveDevUser(this.prisma, request.headers[DEV_USER_HEADER]);
    return true;
  }
}
