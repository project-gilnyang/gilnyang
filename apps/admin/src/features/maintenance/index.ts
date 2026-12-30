// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공개 export 진입점
// 📍 이 파일: apps/admin/src/features/maintenance/index.ts
// 🔨 상태: 구현(2026-12-24) — 어드민 `A5` 서비스 점검 설정 화면
// 🔗 협력 및 연결 — app/(console)/maintenance/page.tsx가 MaintenancePage를 가져다 써요.
// 📚 근거 — 01 §7.3(`A5`), Figma `646:811`
//
// 어드민 API: GET·PUT /api/admin/v1/maintenance (가드 Adm, 점검 가드 예외 — 점검 중에도 운영자는 쓸 수 있어요)
export { MaintenancePage } from './components/MaintenancePage';
