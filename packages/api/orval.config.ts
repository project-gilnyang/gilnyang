// ══════════════════════════════════════════════════════════════
// 👤 담당: A — orval 설정 (Swagger JSON → 프론트용 타입·훅·zod 자동 생성)
// 📍 이 파일: packages/api/orval.config.ts
// 🔨 상태: 기본형 구현(2026-12-20) — 사용자·어드민 각각 "훅+타입"과 "zod" 두 가지를 만들어요.
//          서버용 fetch 함수, 글자 수(countGraphemes) 덮어쓰기는 후속이에요.
// 🔗 협력 및 연결 — openapi/user.json·admin.json(입력, `pnpm --filter @gilnyang/server openapi`로 생성),
//    src/client/axios-instance.ts(`mutator`), src/generated/(출력, 직접 수정 금지).
// 📚 근거 — 06 §0(생성 흐름), 07 §3.3·§5 #4~#5(앱별 생성, 담당이 재생성해 PR에 포함), 08 §8.2 #7(CI 차이 검사).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    `pnpm --filter @gilnyang/api generate`를 실행하면 아래 4개 묶음을 차례로 만들어요.
//
//      | 이름      | 입력             | 만드는 것                                  | 출력 위치                      |
//      | --------- | ---------------- | ------------------------------------------ | ------------------------------ |
//      | user      | user.json        | 타입(models) + TanStack Query 훅(endpoints) | src/generated/user/            |
//      | userZod   | user.json        | 폼 검증용 zod 스키마                       | src/generated/user/zod/        |
//      | admin     | admin.json       | 타입 + 훅                                  | src/generated/admin/           |
//      | adminZod  | admin.json       | zod 스키마                                 | src/generated/admin/zod/       |
//
//    사용자·어드민을 나누는 이유: web은 사용자 API만, admin은 어드민 API만 가져야 해서예요(07 §5 #4).
//
// 📌 사용법
//    - API(컨트롤러·DTO)를 바꾼 담당: ① `pnpm --filter @gilnyang/server openapi`(JSON 갱신)
//      ② `pnpm --filter @gilnyang/api generate`(코드 갱신) ③ 바뀐 JSON과 generated를 함께 커밋.
//    - `src/generated/`는 손으로 고치지 않아요. 고치고 싶으면 서버 DTO나 이 설정을 바꿔요.
//    - `tags-split`은 컨트롤러의 `@ApiTags` 단위로 파일을 나눠요. 여러 명이 동시에 재생성해도 파일이 달라 충돌이 줄어요.

import { defineConfig } from 'orval';

const MUTATOR = { path: './src/client/axios-instance.ts', name: 'customInstance' };

/**
 * 훅·함수 이름을 "요청 방식 + 주소"로 정해요: `GET /cats/cared` → `getCatsCared`(훅은 `useGetCatsCared`).
 * 기본값은 서버 메서드 이름(`catsControllerGetCaredCats`)을 따라가서 길고, 컨트롤러 이름이 바뀌면 프론트 코드도 깨져요.
 * 주소 앞부분(`/api/v1`, `/api/admin/v1`)은 빼고, 주소 조각은 대문자로 이어 붙여요(정책 07의 `useGetMe` 방식).
 * 요청 방식+주소 조합은 API마다 유일해서 이름이 겹치지 않아요.
 */
function operationName(_operation: unknown, route: string, verb: string): string {
  const words = route
    .replace(/^\/api(\/admin)?\/v\d+/, '')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return `${verb}${words.join('')}`;
}

/** 사용자·어드민이 같은 규칙을 쓰도록 만드는 "훅+타입" 설정이에요. */
function hooksConfig(name: 'user' | 'admin') {
  return {
    input: { target: `./openapi/${name}.json` },
    output: {
      mode: 'tags-split' as const,
      target: `./src/generated/${name}/endpoints`,
      schemas: `./src/generated/${name}/models`,
      client: 'react-query' as const,
      httpClient: 'axios' as const,
      clean: true, // 이전에 만든 파일 중 더 이상 없는 API의 파일을 지워요.
      override: { mutator: MUTATOR, operationName },
    },
  };
}

/** 폼 검증용 zod 스키마 설정이에요. 요청 본문·쿼리 규칙(필수·형식)을 만들어 줘요. */
function zodConfig(name: 'user' | 'admin') {
  return {
    input: { target: `./openapi/${name}.json` },
    output: {
      mode: 'tags-split' as const,
      target: `./src/generated/${name}/zod`,
      client: 'zod' as const,
      fileExtension: '.zod.ts',
      clean: true,
      override: { operationName },
    },
  };
}

export default defineConfig({
  user: hooksConfig('user'),
  userZod: zodConfig('user'),
  admin: hooksConfig('admin'),
  adminZod: zodConfig('admin'),
});
