// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/notifications/index.ts
// 🔨 상태: 구현(2026-12-29) — 알림함 `MY9`·`MY9-2`·`MY10`, 탭바 알림 점.
// 🔗 협력 및 연결 — app/(app)/notifications/page.tsx, components/TabBarNavigation.tsx(E)가 불러요.
// 📚 근거 — 00 공통, 01 담당 정책(§6.5), 06 API, 07 기술
//
// GET /api/v1/notifications | 가드 M, A, S | 활동 알림 (커서 무한 스크롤)
// PATCH /api/v1/notifications/:id/read | 가드 M, A, S | 한 건 읽음
// GET /api/v1/notifications/unread-count | 가드 M, A, S | 빨간 점 (활동 + 공지)
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export { NotificationsPage } from './components/NotificationsPage';
export { useHasUnreadNotification } from './hooks/useHasUnreadNotification';
