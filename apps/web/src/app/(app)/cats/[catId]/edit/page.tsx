// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 냥이 정보 수정 페이지 (㉝-1)
// 📍 이 파일: apps/web/src/app/(app)/cats/[catId]/edit/page.tsx
// 📚 근거 — 02 §6.9.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { CatEditForm, fetchPublicCat } from '@/features/cats';

interface PageProps {
  params: Promise<{ catId: string }>;
}

export default async function Page({ params }: PageProps) {
  const { catId } = await params;
  const id = Number(catId);
  if (!Number.isInteger(id) || id < 1) {
    notFound();
  }

  const initialCat = await fetchPublicCat(id);

  return <CatEditForm catId={id} initialCat={initialCat} />;
}
