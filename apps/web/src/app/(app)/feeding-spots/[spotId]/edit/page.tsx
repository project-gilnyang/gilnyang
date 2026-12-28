// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/feeding-spots/[spotId]/edit/page.tsx
// 🔨 상태: 구현(2026-12-28) — 수정 화면 연결
// 📚 근거 — 03 §6.7, Figma ㊹ · ㊹-1
// ══════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SpotEditPage } from '@/features/feeding-spots';

export const metadata: Metadata = {
  title: '밥자리 수정 | 길냥',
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

  return <SpotEditPage spotId={id} />;
}
