// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/guardian/invite-code/page.tsx
// 🔨 상태: 구현(2026-12-24) — 승급 A 흐름 연결. 주소의 `?step`을 읽어서 Suspense로 감싸요.
//
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S | 초대 코드 즉시 승급 (E `consume` → A `promote` → C `setInitial`)
// 화면: ㉕~㉛ 승급 A 초대 코드 (새로고침하면 1단계부터)
// ══════════════════════════════════════════════════════════════
import { Suspense } from 'react';
import type { Metadata } from 'next';

import { PromotionAFlow } from '@/features/guardian';

export const metadata: Metadata = { title: '수호집사 승급' };

export default function Page() {
  return (
    <Suspense>
      <PromotionAFlow />
    </Suspense>
  );
}
