import { MINUTE_IN_SECONDS, HOUR_IN_SECONDS, DAY_IN_SECONDS } from './time.js';

// 정책 01 §6.3의 기본값이에요. 환경변수(JWT_*_TTL_SECONDS)로 바꿀 수 있어요(config/env.validation.ts).
export const USER_ACCESS_TOKEN_TTL_SECONDS = 30 * MINUTE_IN_SECONDS;
export const USER_REFRESH_TOKEN_TTL_SECONDS = 14 * DAY_IN_SECONDS; // 갱신할 때마다 다시 14일
export const USER_REFRESH_TOKEN_MAX_LIFETIME_SECONDS = 90 * DAY_IN_SECONDS; // 처음 로그인부터의 상한
export const ADMIN_ACCESS_TOKEN_TTL_SECONDS = 8 * HOUR_IN_SECONDS; // 어드민은 refresh 없음

// 쿠키 만료는 토큰 만료와 같아요. 서버와 브라우저의 시계가 달라도 되도록 30초 여유를 둬요.
// 환경변수로 받지 않는 고정값이에요.
export const TOKEN_CLOCK_TOLERANCE_SECONDS = 30;
