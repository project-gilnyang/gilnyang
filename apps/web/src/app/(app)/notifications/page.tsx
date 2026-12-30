// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/notifications/page.tsx
// 🔨 상태: 구현(2026-12-29) — 알림함 `MY9`·`MY9-2`·`MY10`. 공지 탭은 `?tab=notice`.
// 🔗 협력 및 연결 — features/notifications. `useSearchParams`를 쓰므로 Suspense로 감싸요.
// 📚 근거 — 정책 01 §6.5
// ══════════════════════════════════════════════════════════════
import { Suspense } from 'react';
import type { Metadata } from 'next';

import { NotificationsPage } from '@/features/notifications';

export const metadata: Metadata = { title: '알림함' };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <NotificationsPage />
    </Suspense>
  );
}
