// ══════════════════════════════════════════════════════════════
// 👤 담당: A — @gilnyang/api 공통 진입점
// 📍 이 파일: packages/api/src/index.ts
// 🔨 상태: 기본형(2026-12-20) — axios 인스턴스와 오류 타입만 내보내요.
// 🔗 협력 및 연결 — client/axios-instance.ts, user.ts · user-zod.ts · admin.ts · admin-zod.ts(아래 표).
// 📚 근거 — 07 §3.3·§5 #4(앱별 생성), 06 §0.
// ══════════════════════════════════════════════════════════════
//
// 🧭 어디서 무엇을 가져오나요?
//    생성된 사용자·어드민 코드는 이름이 겹쳐요(`ErrorResponseDto` 등). 그래서 한 곳에서 다 내보내지 않고 주소(import 경로)로 나눠요.
//
//    | 가져올 것                        | import 경로                | 예                                      |
//    | -------------------------------- | -------------------------- | --------------------------------------- |
//    | 사용자 훅·타입 (web)             | `@gilnyang/api/user`       | `useGetCatsMine`, `PostCatsDto`        |
//    | 사용자 zod 스키마 (web 폼)       | `@gilnyang/api/user/zod`   | `PostCatsBody`                          |
//    | 어드민 훅·타입 (admin)           | `@gilnyang/api/admin`      |                                         |
//    | 어드민 zod 스키마 (admin 폼)     | `@gilnyang/api/admin/zod`  |                                         |
//    | axios 인스턴스, 오류 타입 (공통) | `@gilnyang/api`            | `axiosInstance`, `ErrorType`            |
//
//    web은 `/user`만, admin은 `/admin`만 써요(서로의 API 코드를 가져오지 않기 위해서예요).

export { axiosInstance, customInstance } from './client/axios-instance';
export type { BodyType, ErrorType } from './client/axios-instance';
export { setApiErrorHandlers } from './client/refresh-interceptor';
export type { ApiErrorHandlers } from './client/refresh-interceptor';
