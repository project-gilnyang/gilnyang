// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 환경변수 검증
// 📍 이 파일: apps/server/src/config/env.validation.ts
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
  // JWT_USER_ACCESS_SECRET_KEY: z.string().min(32),
  // JWT_USER_REFRESH_SECRET_KEY: z.string().min(32),
  // JWT_ADMIN_ACCESS_SECRET_KEY: z.string().min(32),
  // KAKAO_CLIENT_ID: z.string().trim().min(1),
  // KAKAO_CLIENT_SECRET: z.string().trim().min(1),
  // KAKAO_REDIRECT_URI: z.url(),
  // OAUTH_STATE_SECRET: z.string().min(32),
  // FRONTEND_URL: z.url(),
  // CORS_ORIGINS: z.string().optional().default(''),
});
// .refine(
//   ({ JWT_USER_ACCESS_SECRET_KEY, JWT_USER_REFRESH_SECRET_KEY }) =>
//     JWT_USER_ACCESS_SECRET_KEY !== JWT_USER_REFRESH_SECRET_KEY,
//   {
//     message: 'Access Token과 Refresh Token 비밀키는 달라야 합니다.',
//     path: ['JWT_REFRESH_SECRET'],
//   },
// );

//infer를 사용해서 envSchema에 적힌 속성들을 그대로 가져야되는 타입으로 선언
export type Env = z.infer<typeof envSchema>;
