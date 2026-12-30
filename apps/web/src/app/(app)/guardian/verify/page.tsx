// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/guardian/verify/page.tsx
// 🔨 상태: 구현(2026-12-24) — 수호집사 인증 위저드 연결. 주소의 `?step` · `?from`을 읽어서 Suspense로 감싸요.
//
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S | 초대 코드 즉시 승급 (위저드 · 승급 A)
// 화면: Step 0~4 수호집사 인증 위저드 (새로고침하면 Step 1부터)
// ══════════════════════════════════════════════════════════════
import { Suspense } from 'react';
import type { Metadata } from 'next';

import { GuardianWizard } from '@/features/guardian';

export const metadata: Metadata = { title: '수호집사 인증' };

export default function Page() {
  return (
    <Suspense>
      <GuardianWizard />
    </Suspense>
  );
}
