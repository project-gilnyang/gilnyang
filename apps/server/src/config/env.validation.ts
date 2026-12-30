// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 환경변수 검증
// 📍 이 파일: apps/server/src/config/env.validation.ts
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import { z } from 'zod';
import {
  ADMIN_ACCESS_TOKEN_TTL_SECONDS,
  USER_ACCESS_TOKEN_TTL_SECONDS,
  USER_REFRESH_TOKEN_MAX_LIFETIME_SECONDS,
  USER_REFRESH_TOKEN_TTL_SECONDS,
} from '../common/constants/auth-constant.js';

// 유효 기간(초). 정하지 않으면 정책 01 §6.3 기본값을 써요.
const ttlSeconds = (defaultSeconds: number) =>
  z.coerce.number().int().positive().default(defaultSeconds);

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']),
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
    // 서명 키 3개는 필수이고 서로 달라야 해요(아래 refine). 개발용과 운영용도 다른 값을 써요.
    JWT_USER_ACCESS_SECRET_KEY: z.string().min(32),
    JWT_USER_REFRESH_SECRET_KEY: z.string().min(32),
    JWT_ADMIN_ACCESS_SECRET_KEY: z.string().min(32),
    JWT_USER_ACCESS_TTL_SECONDS: ttlSeconds(USER_ACCESS_TOKEN_TTL_SECONDS),
    JWT_USER_REFRESH_TTL_SECONDS: ttlSeconds(USER_REFRESH_TOKEN_TTL_SECONDS),
    JWT_USER_REFRESH_MAX_LIFETIME_SECONDS: ttlSeconds(USER_REFRESH_TOKEN_MAX_LIFETIME_SECONDS),
    JWT_ADMIN_ACCESS_TTL_SECONDS: ttlSeconds(ADMIN_ACCESS_TOKEN_TTL_SECONDS),
    // 'false'면 쿠키 이름의 __Host-·__Secure- 접두사와 Secure를 꺼요(로컬 HTTP용). 기본은 'true'예요.
    // 환경변수는 문자열이라 z.coerce.boolean()을 쓰면 'false'도 true가 돼서 enum으로 받아요.
    AUTH_COOKIE_PREFIX_ENABLED: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    // 카카오 로그인: REST API 키 · 클라이언트 시크릿 · 콜백 주소(카카오 콘솔에 등록한 값과 같아야 해요)
    KAKAO_CLIENT_ID: z.string().trim().min(1),
    KAKAO_CLIENT_SECRET: z.string().trim().min(1),
    NAVER_CLIENT_ID: z.string().trim().min(1),
    NAVER_CLIENT_SECRET: z.string().trim().min(1),
    OAUTH_STATE_SECRET: z.string().min(32),
    KAKAO_REDIRECT_URI: z.url(),
    // 동네 검색용. 없어도 서버는 켜지고 검색만 503
    KAKAO_REST_API_KEY: z.string().trim().optional(),
    NAVER_REDIRECT_URI: z.url(),
    WITHDRAWAL_HASH_SALT: z.string().min(16),
    VAPID_PUBLIC_KEY: z.string().trim().min(1),
    VAPID_PRIVATE_KEY: z.string().trim().min(1),
    VAPID_SUBJECT: z
      .string()
      .trim()
      .regex(/^(mailto:|https:\/\/)/),
    // 신규 가입 허용 여부. 'true' 열림 · 'false' 닫힘. 비우거나 없으면 undefined이고,
    // 그때는 운영(production)만 닫히고 개발 · 테스트는 열려요(oauth-login.service.ts).
    // 시행일(2027-01-27) 전 운영에서 팀 밖 신규 가입을 막으려고 추가(2026-12-28 사용자 결정, A 동의).
    SIGNUP_ENABLED: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .enum(['true', 'false'])
        .optional()
        .transform((value) => (value === undefined ? undefined : value === 'true')),
    ),
    // FRONTEND_URL: z.url(),
    // CORS_ORIGINS: z.string().optional().default(''),
  })
  .refine(
    ({
      JWT_USER_ACCESS_SECRET_KEY,
      JWT_USER_REFRESH_SECRET_KEY,
      JWT_ADMIN_ACCESS_SECRET_KEY,
      OAUTH_STATE_SECRET,
    }) =>
      new Set([
        JWT_USER_ACCESS_SECRET_KEY,
        JWT_USER_REFRESH_SECRET_KEY,
        JWT_ADMIN_ACCESS_SECRET_KEY,
        OAUTH_STATE_SECRET,
      ]).size === 4,
    {
      // 값은 오류에 넣지 않고 변수 이름만 알려요.
      message:
        '서명 키 4개(JWT_USER_ACCESS_SECRET_KEY, JWT_USER_REFRESH_SECRET_KEY, JWT_ADMIN_ACCESS_SECRET_KEY, OAUTH_STATE_SECRET)는 서로 달라야 해요.',
    },
  );

//infer를 사용해서 envSchema에 적힌 속성들을 그대로 가져야되는 타입으로 선언
export type Env = z.infer<typeof envSchema>;
