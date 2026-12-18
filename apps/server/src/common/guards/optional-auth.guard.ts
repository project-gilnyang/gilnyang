// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비로그인 통과
// 📍 이 파일: apps/server/src/common/guards/optional-auth.guard.ts
// 🔨 상태: 틀 작성(2026-12-16) — 진짜 검사는 미구현.
// 🔗 협력 및 연결 — admin-auth.guard.ts, auth.guard.ts, guardian.guard.ts, maintenance.guard.ts, suspended-user.guard.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 토큰 검사 · 정지 거절은 미구현이라 지금은 항상 통과시키고, 개발 · 테스트에서만 임시 사용자를 담아요.

import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { DEV_USER_HEADER, isStubAllowed, resolveDevUser } from './dev-user.js';
import { AuthRequest } from '../decorators/req-user.decorator.js';
import { PrismaService } from '../../database/prisma.service.js';

//CanActivate: nest에서 정해둔 가드의 양식 (인터페이스), 반환값은 true false
//UseGuards()가 붙어 있으면 nest가 canActivate를 호출해 true면 컨트롤러를 실행
//OptionalAuthGuard: 로그인하지 않아도 통과시키고, 로그인했으면 request.user에 담음
//개발용 헤더를 요청에서 읽어서 request.user에 담음
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    if (isStubAllowed()) {
      request.user = await resolveDevUser(this.prisma, request.headers[DEV_USER_HEADER]);
    }
    return true;
  }
}
