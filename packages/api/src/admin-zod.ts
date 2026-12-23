// 👤 담당: A — 어드민 zod 스키마 진입점 (`import { ... } from '@gilnyang/api/admin/zod'`)
// 📍 packages/api/src/admin-zod.ts · 어드민은 아직 `api.schemas.zod.ts`(공통 오류 스키마)만 있어요.
//
// TODO(어드민 API가 처음 생길 때): 훅과 마찬가지로 `generated/admin/zod/index.zod.ts`가 생기면 그것으로 바꿔요.
export * from './generated/admin/zod/api.schemas.zod';
