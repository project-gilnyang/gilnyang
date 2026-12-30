// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/me/notification-settings/page.tsx
// 🔨 상태: 구현(2026-12-30) — 알림 설정 `MY11`. 하단 탭바는 없어요(탭 그룹 밖).
// 🔗 협력 및 연결 — features/web-push의 WebPushPage가 API 연결과 화면을 맡아요.
// 📚 근거 — 정책 01 §6.6
//
// 알림을 꺼도 알림함에는 계속 저장. API는 정책 06의 push-setting · push-subscriptions.
// 화면: MY11 알림 설정
import type { Metadata } from 'next';

import { WebPushPage } from '@/features/web-push';

export const metadata: Metadata = { title: '알림 설정' };

export default function Page() {
  return <WebPushPage />;
}
