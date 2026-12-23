// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/login/page.tsx
// 🔨 상태: 구현(2026-12-22) — 로그인 ⓪ · ⓪-1 · ⓪-2
// 🔗 협력 및 연결 — features/auth(AuthPage)
// 📚 근거 — 01 §4.1·§6.2, Figma ⓪ `73:2`
//
// AuthPage 안의 useSearchParams(?error= 읽기)는 Suspense로 감싸야 빌드가 막히지 않아요.
// 로그인 성공 후에는 항상 홈이에요(returnTo는 위저드 Step 0만 사용).
import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AuthPage } from '@/features/auth';

export const metadata: Metadata = {
  title: '로그인',
};

export default function Page() {
  return (
    <Suspense>
      <AuthPage />
    </Suspense>
  );
}
