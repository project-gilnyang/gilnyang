// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 로그인 `A1` 상수
// 📍 이 파일: apps/admin/src/features/auth/constants.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — AdminLoginPage.tsx, hooks/useAdminLogin.ts, hooks/useRedirectIfLoggedIn.ts, providers/AdminApiErrorHandlerBridge.tsx
// 📚 근거 — 01 §7.1(어드민 로그인 `A1`), Figma `A1 로그인` 644:686
// ══════════════════════════════════════════════════════════════

/** 어드민 로그인 화면 주소예요. */
export const ADMIN_LOGIN_PATH = '/login';

/** 로그인에 성공하면 이동하는 곳이에요. 사이드바(어드민 셸)는 `(console)` 레이아웃이 붙여 줘요. */
export const ADMIN_HOME_PATH = '/';

/** 로그인 확인 때문에 화면을 숨기는 최대 시간이에요(서버가 늦어도 로그인 화면을 보여 주기 위해서예요). */
export const LOGIN_CHECK_TIMEOUT_MS = 2000;

/** 서버 문구를 읽지 못하는 오류(네트워크 끊김·500 등)에 보여 주는 문구예요(제안값). */
export const LOGIN_FALLBACK_ERROR_MESSAGE = '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.';

/** 운영자 로그인이 풀려 로그인 화면으로 보낼 때 띄우는 안내예요(web과 같은 문구, 제안값). */
export const LOGIN_REQUIRED_MESSAGE = '로그인이 필요해요. 로그인 화면으로 이동해요.';
