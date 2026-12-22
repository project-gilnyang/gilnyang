// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/feeding-spots/[spotId]/sos/new/page.tsx
// 🔨 상태: 구현(2026-12-22) — spotId 검사 후 SosCreatePage를 그려요.
// 📚 정책 04 §6.6 · 화면 ⑪~⑮
//
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S | SOS 작성
// ══════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SosCreatePage } from '@/features/feeding-sos';

export const metadata: Metadata = {
  title: '급식 SOS 요청하기 | 길냥',
};

interface PageProps {
  params: Promise<{ spotId: string }>;
}

export default async function Page({ params }: PageProps) {
  const { spotId } = await params;
  const id = Number(spotId);
  if (!Number.isInteger(id) || id < 1) {
    notFound();
  }

  return <SosCreatePage spotId={id} />;
}
