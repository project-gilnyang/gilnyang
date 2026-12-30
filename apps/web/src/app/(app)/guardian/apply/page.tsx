// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/guardian/apply/page.tsx
// 🔨 상태: 구현(2026-12-24) — 승급 B 흐름 연결. 주소의 `?step`을 읽어서 Suspense로 감싸요.
//
// GET /api/v1/guardian/applications/me | 가드 M, A | 내 심사 중 신청 (있으면 접수 완료 화면)
// POST /api/v1/guardian/applications | 가드 M, A, S | 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)
// 화면: 승급 B Step 1~3 · 접수 완료 (새로고침하면 Step 1부터, 심사 중이면 접수 완료)
// ══════════════════════════════════════════════════════════════
import { Suspense } from 'react';
import type { Metadata } from 'next';

import { PromotionBFlow } from '@/features/guardian';

export const metadata: Metadata = { title: '수호집사 승급 신청' };

export default function Page() {
  return (
    <Suspense>
      <PromotionBFlow />
    </Suspense>
  );
}
