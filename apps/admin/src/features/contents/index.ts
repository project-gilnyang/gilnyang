// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 콘텐츠 관리 공개 export 진입점
// 📍 이 파일: apps/admin/src/features/contents/index.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — app/(console)/contents/**/page.tsx
// ══════════════════════════════════════════════════════════════
//
// 라우트(page.tsx)는 주소를 해석해 화면 컴포넌트에 넘기고, 화면 안에서 어드민 API를 부른다.
export { ContentsPage } from './components/ContentsPage';
export { ContentDetailPage } from './components/ContentDetailPage';
export { ContentNotFound } from './components/ContentNotFound';
export { parseContentId, parseContentListParams } from './utils/content-params';
