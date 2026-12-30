// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/maintenance/page.tsx
// 🔨 상태: 구현(2026-12-23) — `㊽-1` 점검 중
// 🔗 협력 및 연결 — features/maintenance(MaintenancePage)
// 📚 근거 — 01 §6.8, Figma `㊽-1` `620:674`
//
// 사용자 GET 점검 및 어드민 전체는 점검 가드 예외.
// GET /api/v1/maintenance | 가드 **없음** | 점검 여부 (점검 중에도 응답)
// 이 화면으로 보내는 일(503 → /maintenance)은 axios 전역 인터셉터가 맡아요(후속 작업, 아직 연결 전).
// 실제 URL은 Figma 및 팀 확인 후 확정.
import type { Metadata } from 'next';

import { MaintenancePage } from '@/features/maintenance';

export const metadata: Metadata = {
  title: '점검 중',
};

export default function Page() {
  return <MaintenancePage />;
}
