// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 로그인 화면 상수
// 📍 이 파일: apps/web/src/features/auth/constants.ts
// 🔨 상태: 구현(2026-12-22) · SIGNUP_CLOSED 문구 추가(2026-12-28)
// 🔗 협력 및 연결 — components/AuthPage.tsx · SocialLoginButton.tsx, hooks/useLoginErrorNotice.ts
// 📚 근거 — 01 §4.1(⓪ ⓪-1 ⓪-2), §6.2(실패 이동·스낵바 문구), 서버 auth/oauth/oauth.service.ts · oauth-login.service.ts
// ══════════════════════════════════════════════════════════════

export const HOME_PATH = '/';
export const LOGIN_PATH = '/login';

// 수호집사 인증 시작하기가 이동할 주소(위저드 Step 0, D 담당).
// ⚠️ 임시: 위저드 경로가 아직 정해지지 않아 `/guardian/verify`로 연결해 둬요. D가 정하면 이 한 줄만 바꿔요.
export const GUARDIAN_WIZARD_START_PATH = '/guardian/verify';

// 소셜 로그인 시작 주소. 서버가 state를 만들고 카카오·네이버 로그인 화면으로 302 이동시켜요.
// ⓪에서는 returnTo를 붙이지 않아요(로그인 성공 후 항상 홈, 정책 01 §6.2). returnTo는 위저드 Step 0만 써요.
export type SocialProvider = 'kakao' | 'naver';
export const getSocialLoginPath = (provider: SocialProvider) =>
  `/api/v1/auth/oauth/${provider}/login`;

// 서버가 로그인 실패 때 `/login?error=값`으로 보내는 값과 스낵바 문구예요(서버 oauth.service.ts · oauth-login.service.ts).
//   LOGIN_FAILED   ⓪-1  소셜 로그인 중 오류      (정책 01 §6.2)
//   REJOIN_BLOCKED ⓪-2  탈퇴 후 14일 안 재로그인  (정책 01 §6.2)
//   SIGNUP_CLOSED  ⓪    가입이 닫혀 있을 때 처음 보는 계정 (정책 01 §6.2, 시행일 전 운영, 2026-12-28)
//                       ⚠️ 시행일이 바뀌면 이 문구의 날짜도 함께 바꿔요.
// 사용자가 소셜 화면에서 취소하면 `?error=` 없이 `/login`으로 와요(안내 없음).
export const LOGIN_ERROR_MESSAGES = {
  LOGIN_FAILED: '로그인에 실패했어요. 다시 시도해 주세요.',
  REJOIN_BLOCKED: '탈퇴 후 14일 동안은 다시 가입할 수 없어요.',
  SIGNUP_CLOSED: '2027년 1월 27일부터 가입할 수 있어요.',
} as const;

export type LoginErrorCode = keyof typeof LOGIN_ERROR_MESSAGES;

const LOGIN_ERROR_CODES = Object.keys(LOGIN_ERROR_MESSAGES);

/** `?error=` 값이 우리가 아는 오류인지 확인해요(모르는 값은 스낵바를 띄우지 않아요). */
export const isLoginErrorCode = (value: string): value is LoginErrorCode =>
  LOGIN_ERROR_CODES.includes(value);
