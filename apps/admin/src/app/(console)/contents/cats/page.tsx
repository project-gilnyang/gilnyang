// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` cats 목록 (라우팅 페이지)
// 📍 이 파일: apps/admin/src/app/(console)/contents/cats/page.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — features/contents (ContentsPage)
// ══════════════════════════════════════════════════════════════
import { ContentsPage, parseContentListParams } from '@/features/contents';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseContentListParams('cats', await searchParams);
  // 작성자 필터·탭이 바뀌면 검색창의 입력값을 새로 시작한다.
  return <ContentsPage key={`cats-${params.userId ?? ''}`} type="cats" params={params} />;
}
