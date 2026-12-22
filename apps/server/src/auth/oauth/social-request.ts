// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 소셜 서비스(네이버·카카오)에 요청을 보내는 공통 도구
// 📍 이 파일: apps/server/src/auth/oauth/social-request.ts
// 🔗 협력 및 연결 — naver.client.ts · kakao.client.ts가 가져다 써요(두 곳이 똑같은 코드를 갖지 않도록 하나로 뺐어요).
//
// 이 파일이 하는 일 (딱 두 가지)
//   1) socialLoginFailedError  → 소셜 쪽 실패를 알리는 오류 하나(원인을 사용자에게 알려 주지 않아요)
//   2) requestSocialJson       → 요청을 보내고 JSON 본문을 돌려주는 함수(10초 제한, 어떤 실패든 위 오류로 통일)
// ══════════════════════════════════════════════════════════════

import { UnauthorizedException } from '@nestjs/common';

// 소셜 서비스가 10초 안에 대답하지 않으면 요청을 끊어요(무한 대기 방지)
const SOCIAL_REQUEST_TIMEOUT_MS = 10_000;

// 소셜 쪽에서 나가는 오류 — 어떤 실패든 이 하나로 통일해요. 원인(토큰 · Secret · 상태 코드)은 담지 않아요.
export function socialLoginFailedError() {
  return new UnauthorizedException('로그인에 실패했어요. 다시 시도해 주세요.');
}

// 소셜 서비스에 요청을 보내고 JSON 본문을 돌려줘요.
//   네트워크 오류 · 시간 초과 · 4xx/5xx 응답 · JSON이 아닌 본문 → 모두 socialLoginFailedError 하나로 던져요.
//   토큰 · Secret · code_verifier는 로그와 오류 메시지에 넣지 않아요.
export async function requestSocialJson(url: string, options: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      // 대답이 없을 때 무한정 기다리지 않도록 10초 뒤 요청을 끊어요
      signal: AbortSignal.timeout(SOCIAL_REQUEST_TIMEOUT_MS),
    });
  } catch {
    // 네트워크 오류 · 시간 초과
    throw socialLoginFailedError();
  }

  // 소셜 서비스가 4xx · 5xx로 응답한 경우
  if (!response.ok) throw socialLoginFailedError();

  try {
    return (await response.json()) as unknown;
  } catch {
    // JSON이 아닌 응답
    throw socialLoginFailedError();
  }
}
