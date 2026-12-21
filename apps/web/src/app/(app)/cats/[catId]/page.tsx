// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 상세 페이지 (⑤-A 타인 · ⑤-B 내 글 · SEO)
// 📍 이 파일: apps/web/src/app/(app)/cats/[catId]/page.tsx
// 📚 근거 — 02 §6.11 ~ §6.14.
// ══════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CatDetailView, fetchPublicCat } from '@/features/cats';

interface PageProps {
  params: Promise<{ catId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { catId } = await params;
  const cat = await fetchPublicCat(Number(catId));

  if (!cat) {
    return {
      title: '고양이 상세 | 길냥',
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${cat.name} · ${cat.regionName}`,
    description: cat.note ?? `${cat.regionName}에서 만난 길냥이 도감 카드`,
    robots: { index: true, follow: true },
  };
}

export default async function Page({ params }: PageProps) {
  const { catId } = await params;
  const id = Number(catId);
  if (!Number.isInteger(id) || id < 1) {
    notFound();
  }

  const initialCat = await fetchPublicCat(id);

  return <CatDetailView catId={id} initialCat={initialCat} />;
}
