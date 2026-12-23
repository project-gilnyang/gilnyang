// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/feeding-sos/[sosId]/page.tsx
// 🔨 상태: 구현(2026-12-22) — sosId 검사 후 SosDetailPage를 그려요.
// 📚 정책 04 §6.7 ~ §6.11 · 화면 ⑦-1 · ⑧-2 · ⑯ · ⑰ ~ ㉑ · ㊱ · ㊱-1
//
// GET /api/v1/feeding-sos/:sosId | 가드 M, A, G, S | 상세 (`canView` + 수락자 예외, `㊱` · `㊱-1` · `㉟`)
// POST /api/v1/feeding-sos/:sosId/{close · accept · give-up · complete · cancel-complete}
// ══════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SosDetailPage } from '@/features/feeding-sos';

export const metadata: Metadata = {
  title: '급식 SOS 요청 상세 | 길냥',
};

interface PageProps {
  params: Promise<{ sosId: string }>;
}

export default async function Page({ params }: PageProps) {
  const { sosId } = await params;
  const id = Number(sosId);
  if (!Number.isInteger(id) || id < 1) {
    notFound();
  }

  return <SosDetailPage sosId={id} />;
}
