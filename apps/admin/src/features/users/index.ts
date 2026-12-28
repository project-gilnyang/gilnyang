// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 관리 공개 export 진입점
// 📍 이 파일: apps/admin/src/features/users/index.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — app/(console)/users/page.tsx · [userId]/page.tsx
// ══════════════════════════════════════════════════════════════
//
// 라우트(page.tsx)는 주소를 해석해서 화면 컴포넌트에 넘기고, 화면 안에서 어드민 API를 불러요.
export { UsersPage } from './components/UsersPage';
export { UserDetailPage } from './components/UserDetailPage';
export { UserNotFound } from './components/UserNotFound';
export { parseUserId, parseUserListParams } from './utils/user-params';
