// ══════════════════════════════════════════════════════════════
// 👤 담당: A — MY 홈 표시 규칙(순수 함수)
// 📍 이 파일: apps/web/src/features/users/my-home.ts
// 🔨 상태: 구현(2026-12-29) — 화면과 분리해 두어 규칙만 따로 읽고 시험할 수 있어요.
// 📚 근거 — 정책 01 §6.4(역할 · 심사 상태별 콜아웃 4종: `MY1` 신청 없음 · `MY2` 심사 중 · `MY3` 반려 · `MY4` 수호집사)
// ══════════════════════════════════════════════════════════════
import { CALLOUTS, PROVIDER_LINES, type CalloutContent } from './constants';

export type MyRole = 'BUTLER' | 'GUARDIAN_BUTLER';
export type MyApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** MY 홈이 읽는 `GET /me` 값이에요(생성 타입의 일부만 받아서 미리보기에서도 같은 모양을 써요). */
export interface MyHomeUser {
  nickname: string;
  profileImageUrl: string | null;
  provider: string;
  role: MyRole;
  latestApplication: { status: MyApplicationStatus } | null;
}

/**
 * 승급 콜아웃을 고릅니다. 수호집사는 콜아웃이 없어요(`null`).
 * 집사는 최근 신청이 심사 중이면 `MY2`, 반려면 `MY3`, 그 밖에는 `MY1`이에요.
 * (`APPROVED`인데 집사인 경우는 정상 흐름에 없어 신청 없음으로 다뤄요.)
 */
export function pickCallout(
  user: Pick<MyHomeUser, 'role' | 'latestApplication'>,
): CalloutContent | null {
  if (user.role === 'GUARDIAN_BUTLER') return null;

  switch (user.latestApplication?.status) {
    case 'PENDING':
      return CALLOUTS.pending;
    case 'REJECTED':
      return CALLOUTS.rejected;
    default:
      return CALLOUTS.apply;
  }
}

/** `카카오로 로그인 중` 같은 줄이에요. 모르는 제공사면 `null`이라 줄을 그리지 않아요. */
export function providerLine(provider: string): string | null {
  return PROVIDER_LINES[provider] ?? null;
}
