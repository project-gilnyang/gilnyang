// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지
// 📍 이 파일: apps/admin/src/app/(console)/maintenance/page.tsx
// 🔨 상태: 구현(2026-12-24) — 어드민 `A5` 서비스 점검 설정
// 🔗 협력 및 연결 — features/maintenance(MaintenancePage). 공통 셸(사이드바·계정)은 `(console)/layout.tsx`가 그려요.
// 📚 근거 — 01 §7.3(`A5`), Figma `646:811`
import { MaintenancePage } from '@/features/maintenance';

export default function Page() {
  return <MaintenancePage />;
}
