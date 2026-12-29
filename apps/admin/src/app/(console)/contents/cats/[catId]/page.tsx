// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` cats 상세 (라우팅 페이지)
// 📍 이 파일: apps/admin/src/app/(console)/contents/cats/[catId]/page.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — features/contents (ContentDetailPage, ContentNotFound)
// ══════════════════════════════════════════════════════════════
import {
  ContentDetailPage,
  ContentNotFound,
  parseContentId,
  parseContentListParams,
} from '@/features/contents';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ catId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ catId }, query] = await Promise.all([params, searchParams]);
  const list = parseContentListParams('cats', query);
  const id = parseContentId(catId);
  if (id === null) return <ContentNotFound type="cats" list={list} />;
  return <ContentDetailPage type="cats" id={id} list={list} />;
}
