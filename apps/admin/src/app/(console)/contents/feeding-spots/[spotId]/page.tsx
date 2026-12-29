// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` feeding-spots 상세 (라우팅 페이지)
// 📍 이 파일: apps/admin/src/app/(console)/contents/feeding-spots/[spotId]/page.tsx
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
  params: Promise<{ spotId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ spotId }, query] = await Promise.all([params, searchParams]);
  const list = parseContentListParams('feeding-spots', query);
  const id = parseContentId(spotId);
  if (id === null) return <ContentNotFound type="feeding-spots" list={list} />;
  return <ContentDetailPage type="feeding-spots" id={id} list={list} />;
}
