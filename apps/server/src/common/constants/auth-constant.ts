import { MINUTE_IN_SECONDS, HOUR_IN_SECONDS, DAY_IN_SECONDS } from './time.js';

// 정책 01 §6.3의 기본값이에요. 환경변수(JWT_*_TTL_SECONDS)로 바꿀 수 있어요(config/env.validation.ts).
export const USER_ACCESS_TOKEN_TTL_SECONDS = 30 * MINUTE_IN_SECONDS;
export const USER_REFRESH_TOKEN_TTL_SECONDS = 14 * DAY_IN_SECONDS; // 갱신할 때마다 다시 14일
export const USER_REFRESH_TOKEN_MAX_LIFETIME_SECONDS = 90 * DAY_IN_SECONDS; // 처음 로그인부터의 상한
export const ADMIN_ACCESS_TOKEN_TTL_SECONDS = 8 * HOUR_IN_SECONDS; // 어드민은 refresh 없음

// 쿠키 만료는 토큰 만료와 같아요. 서버와 브라우저의 시계가 달라도 되도록 30초 여유를 둬요.
// 환경변수로 받지 않는 고정값이에요.
export const TOKEN_CLOCK_TOLERANCE_SECONDS = 30;

// 쿠키 이름의 기본 부분이에요. 접두사(__Host-·__Secure-)는 CookieService가 붙여요(정책 01 §6.3).
export const COOKIE_BASE_NAMES = {
  userAccess: 'gn_at',
  userRefresh: 'gn_rt',
  adminAccess: 'gn_admin_at',
} as const;

// refresh 쿠키는 이 경로로 가는 요청에만 실려요.
export const USER_REFRESH_COOKIE_PATH = '/api/v1/auth/refresh';

// ── 소셜 로그인 도중에만 쓰는 임시 쿠키 2개 (정책에 없어서 사용자와 정한 값, 정책 미개정) ──
// 로그인 시작 때 심고, 콜백에서 읽은 뒤 바로 지워요. 접두사는 CookieService가 붙여요(__Secure-).
//   codeVerifier     → 네이버로 보내지 않는 PKCE 비밀값
//   transactionNonce → state 안에 든 번호와 짝을 맞추는 일회용 번호
export const OAUTH_COOKIE_BASE_NAMES = {
  codeVerifier: 'gn_oauth_v',
  transactionNonce: 'gn_oauth_n',
} as const;

// 이 경로의 요청(로그인 시작·콜백, 모든 소셜 서비스)에만 실려요. __Host-는 경로가 '/'로 고정이라 못 써요.
export const OAUTH_COOKIE_PATH = '/api/v1/auth/oauth';

// 로그인 화면에 머물 수 있는 시간. state 유효 시간(10분)과 같아요.
export const OAUTH_COOKIE_TTL_SECONDS = 10 * MINUTE_IN_SECONDS;

// ── 어드민 로그인 요청 제한 (정책 01 §7.1, "IP당 1분에 5회"는 정책의 제안값이라 팀 확인 전) ──
// 성공·실패와 상관없이 같은 IP가 1분 안에 6번째 요청을 하면 429예요. 로그인 API에만 걸어요.
export const ADMIN_LOGIN_RATE_LIMIT = { limit: 5, ttlMs: 60 * 1000 } as const;

// 서버 앞에서 방문자 IP를 적어 주는 "믿을 수 있는 중간 지점" 개수예요(Express `trust proxy`).
// 요청 길: Cloudflare → nginx → admin(Next, rewrites) → server. nginx가 방문자 실제 IP를 맨 오른쪽에 적고
// Next는 헤더를 덧붙이지 않아서(Next 16.5.1 소스 확인) 서버에서 보면 1개만 믿으면 방문자 IP가 나와요.
// 숫자를 키우면 왼쪽의 위조 가능한 값까지 믿게 되니 길이 바뀔 때만 함께 바꿔요.
export const TRUSTED_PROXY_HOPS = 1;
