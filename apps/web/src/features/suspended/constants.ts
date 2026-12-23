// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 정지 화면 상수
// 📍 이 파일: apps/web/src/features/suspended/constants.ts
// 🔨 상태: 구현(2026-12-23) — Figma `㊽-2` `623:674` 문구
// 🔗 협력 및 연결 — hooks/useSuspended.ts, components/SuspendedPage.tsx
// 📚 근거 — 01 §6.8(안내 + `로그아웃` 버튼만, 정지 사유는 표시하지 않음)
// ══════════════════════════════════════════════════════════════

/** 로그아웃한 뒤와 정지가 아닐 때 가는 곳이에요. 정책의 `①`(홈 지도)이에요. */
export const HOME_PATH = '/';

/** 로그인하지 않은 사람이 이 화면을 열었을 때 가는 곳이에요. */
export const LOGIN_PATH = '/login';

export const SUSPENDED_EMOJI = '🚫';
export const SUSPENDED_TITLE = '이용이 정지된 계정이에요';
export const SUSPENDED_DESCRIPTION = '운영 정책에 따라 이용이 제한됐어요.';

export const LOGOUT_LABEL = '로그아웃';

/** 로그아웃 요청이 실패했을 때 스낵바 문구예요(정책에 문구가 없어 제안값, 정책 미개정). */
export const LOGOUT_FAILED_MESSAGE = '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.';
