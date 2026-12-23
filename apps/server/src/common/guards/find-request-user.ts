// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 쿠키로 로그인한 사용자 찾기 (AuthGuard·OptionalAuthGuard 공용)
// 📍 이 파일: apps/server/src/common/guards/find-request-user.ts
// 🔨 상태: 구현(2026-12-20)
// 🔗 협력 및 연결 — auth.guard.ts, optional-auth.guard.ts, auth/token.service.ts, auth/cookie.service.ts, database/prisma.service.ts.
// 📚 근거 — 01 §3.2(가드 5종), §6.3(쿠키·토큰). "토큰에는 사용자 ID만 있고 역할·상태는 DB에서 매번 읽는다."
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    요청에 실린 access 쿠키로 "이 요청을 보낸 사용자가 누구인지" 찾아요. 순서는 이래요.
//
//      ① 쿠키에서 access 토큰을 꺼내요              (없으면 비로그인)
//      ② 토큰의 서명·만료를 확인해요                (위조·만료면 비로그인)
//      ③ 토큰의 userId로 DB에서 사용자를 읽어요     (없으면 비로그인)
//      ④ 탈퇴한 사용자(WITHDRAWN)는 비로그인으로 봐요
//      ⑤ { id, role, status }를 돌려줘요
//
//    왜 DB를 매번 읽나요? 토큰에 role·status를 넣으면 승급·정지가 토큰이 만료될 때(최대 30분)까지 반영되지 않아요.
//    그래서 토큰에는 id만 넣고, 역할·상태는 요청마다 DB에서 읽어요(01 §3.2).
//
//    정지(SUSPENDED) 사용자는 여기서 걸러내지 않아요. 정지 여부로 막을지는 가드마다 달라요.
//      - AuthGuard: 통과시키고 request.user에 담아요 → 정지 거절은 SuspendedUserGuard가 해요.
//      - OptionalAuthGuard: 정지면 403이에요.

import type { CookieService } from '../../auth/cookie.service.js';
import type { TokenService } from '../../auth/token.service.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { AuthRequest, RequestUser } from '../decorators/req-user.decorator.js';

export async function findRequestUser(
  deps: { tokenService: TokenService; cookieService: CookieService; prisma: PrismaService },
  request: AuthRequest,
): Promise<RequestUser | null> {
  const token = deps.cookieService.getUserAccessToken(request);
  if (!token) {
    return null;
  }

  const payload = deps.tokenService.verifyUserAccessToken(token);
  if (!payload) {
    return null;
  }

  const user = await deps.prisma.db.orm.public.User.first({ id: payload.userId });
  if (!user || user.status === 'WITHDRAWN') {
    return null;
  }

  return { id: user.id, role: user.role, status: user.status };
}
