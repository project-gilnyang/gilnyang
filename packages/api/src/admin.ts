// 👤 담당: A — 어드민 API 훅·타입 진입점 (`import { ... } from '@gilnyang/api/admin'`)
// 📍 packages/api/src/admin.ts · 내용은 모두 orval이 만든 `src/generated/admin/`에서 가져와요(직접 수정 금지).
//
// TODO(어드민 API가 처음 생길 때): 지금은 어드민 API가 0개라 훅 폴더(`generated/admin/endpoints`)가 만들어지지 않아요.
//   첫 어드민 API를 올리는 담당이 `pnpm --filter @gilnyang/api generate` 후 아래 줄을 추가해요.
//   export * from './generated/admin/endpoints';
export * from './generated/admin/models';
