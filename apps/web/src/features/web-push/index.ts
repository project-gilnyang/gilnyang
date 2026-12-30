// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/web-push/index.ts
// 🔨 상태: 구현(2026-12-30) — 알림 설정 `MY11`
// 📚 근거 — 정책 01 §6.6
// ══════════════════════════════════════════════════════════════
//
// POST /api/v1/me/push-subscriptions | 가드 M, A, S | 웹 푸시 구독 (`endpoint` UPSERT)
// DELETE /api/v1/me/push-subscriptions | 가드 M, A | 구독 삭제 (로그아웃 때 서버가 함께 처리)
// PATCH /api/v1/me/push-setting | 가드 M, A, S | 알림 받기 켜기 · 끄기
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export { WebPushPage } from './components/WebPushPage';
