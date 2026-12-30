// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/suspended/page.tsx
// 🔨 상태: 구현(2026-12-23) — `㊽-2` 정지된 계정 안내
// 🔗 협력 및 연결 — features/suspended(SuspendedPage)
// 📚 근거 — 01 §6.8, Figma `㊽-2` `623:674`
//
// 정지 사유는 표시하지 않음. 소셜 로그인 콜백이 정지 계정을 이 주소(`/suspended`)로 보내요(서버, 쿠키 발급 후).
// 403 USER_SUSPENDED를 이 화면으로 보내는 일은 axios 전역 인터셉터가 맡아요(후속 작업, 아직 연결 전).
// 실제 URL은 Figma 및 팀 확인 후 확정.
import type { Metadata } from 'next';

import { SuspendedPage } from '@/features/suspended';

export const metadata: Metadata = {
  title: '이용 정지',
};

export default function Page() {
  return <SuspendedPage />;
}
