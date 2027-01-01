// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Swagger JSON 파일 만들기
// 📍 이 파일: apps/server/src/openapi/generate-openapi.ts
// 🔨 상태: 구현(2026-12-20) — `pnpm --filter @gilnyang/server openapi`로 실행해요.
// 🔗 협력 및 연결 — common/swagger/swagger.ts, app.module.ts(SWAGGER_MODULES), packages/api/openapi(출력 위치).
// 📚 근거 — 07 §5 #5(엔드포인트 담당이 orval 재생성), 08 §8.2 #7(CI의 API 계약 검사).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    서버를 켜지 않고(DB·포트 없이) 사용자·어드민 Swagger 문서를 JSON 파일 두 개로 저장해요.
//      packages/api/openapi/user.json, admin.json  ← orval이 이 파일을 읽어서 프론트 코드를 만들어요(다음 작업).
//    API(컨트롤러·DTO)를 바꾼 담당이 이 명령을 다시 실행해서 JSON 변경을 PR에 포함해요. CI는 같은 명령을 돌려 차이를 검사해요.
//
// 🔑 같은 코드면 항상 같은 파일이 나오게 하려고
//    - NODE_ENV를 production으로 고정해서 개발용 로그인 모듈이 빠져요(운영 API만 계약에 들어가요).
//    - 환경변수 검사를 통과할 가짜 값을 넣어요. 실제 DB 접속·토큰 서명은 하지 않으므로 비밀값이 아니에요.
//    - `app.init()`·`listen()`을 부르지 않아서 DB 연결 확인(onModuleInit)이 실행되지 않아요.
//
// ⚠️ 빌드된 파일(dist)로 실행해요. 그래서 package.json의 `openapi` 스크립트가 build를 먼저 해요.

import 'reflect-metadata';

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// 환경변수는 AppModule을 불러오기 "전에" 넣어야 해서 아래에서 동적으로 import해요.
const PLACEHOLDER_ENV = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://openapi:openapi@127.0.0.1:5432/openapi',
  JWT_USER_ACCESS_SECRET_KEY: 'openapi-placeholder-user-access-key-00000',
  JWT_USER_REFRESH_SECRET_KEY: 'openapi-placeholder-user-refresh-key-0000',
  JWT_ADMIN_ACCESS_SECRET_KEY: 'openapi-placeholder-admin-access-key-000',
  // 소셜 로그인(네이버). OAUTH_STATE_SECRET은 위 서명 키 3개와 달라야 해요.
  KAKAO_CLIENT_ID: 'openapi-placeholder',
  KAKAO_CLIENT_SECRET: 'openapi-placeholder',
  KAKAO_REDIRECT_URI: 'http://localhost:3000/openapi-placeholder',
  NAVER_CLIENT_ID: 'openapi-placeholder',
  NAVER_CLIENT_SECRET: 'openapi-placeholder',
  NAVER_REDIRECT_URI: 'http://localhost:3000/openapi-placeholder',
  OAUTH_STATE_SECRET: 'openapi-placeholder-oauth-state-key-000',
  // 재가입 차단 해시 salt(16자 이상). 문서만 만들 때는 해시를 계산하지 않아서 가짜 값이에요.
  WITHDRAWAL_HASH_SALT: 'openapi-placeholder-withdrawal-salt-0000',
  // 어드민 접속기록 로그 그룹(D21). 운영(production)에서는 필수라서 문서를 만들 때도 필요해요.
  // 문서만 만들고 요청을 받지 않으므로 실제로 전송하지 않아요(가짜 값).
  ADMIN_ACCESS_LOG_GROUP: '/openapi-placeholder/admin-access',
} as const;

// dist/openapi/ → 저장소 루트(…/dist/openapi → apps/server → apps → 루트)
const OUTPUT_DIR = path.resolve(import.meta.dirname, '../../../../packages/api/openapi');

async function main(): Promise<void> {
  Object.assign(process.env, PLACEHOLDER_ENV);

  const { NestFactory } = await import('@nestjs/core');
  const { AppModule, SWAGGER_MODULES } = await import('../app.module.js');
  const { buildSwaggerDocuments } = await import('../common/swagger/swagger.js');

  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  const documents = buildSwaggerDocuments(app, SWAGGER_MODULES);

  await mkdir(OUTPUT_DIR, { recursive: true });
  for (const [name, document] of Object.entries(documents)) {
    // 끝에 줄바꿈을 붙이는 이유: 편집기·Git이 "파일 끝 줄바꿈 없음"으로 보지 않게 하려고요.
    await writeFile(
      path.join(OUTPUT_DIR, `${name}.json`),
      `${JSON.stringify(document, null, 2)}\n`,
    );
    console.log(
      `저장: packages/api/openapi/${name}.json (경로 ${Object.keys(document.paths).length}개)`,
    );
  }

  await app.close();
}

main().catch((error: unknown) => {
  console.error('Swagger JSON을 만들지 못했어요.', error);
  process.exit(1);
});
