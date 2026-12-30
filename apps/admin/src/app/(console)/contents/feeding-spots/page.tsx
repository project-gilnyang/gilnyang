// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` feeding-spots 목록 (라우팅 페이지)
// 📍 이 파일: apps/admin/src/app/(console)/contents/feeding-spots/page.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — features/contents (ContentsPage)
// ══════════════════════════════════════════════════════════════
import { ContentsPage, parseContentListParams } from '@/features/contents';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseContentListParams('feeding-spots', await searchParams);
  // 작성자 필터·탭이 바뀌면 검색창의 입력값을 새로 시작한다.
  return (
    <ContentsPage
      key={`feeding-spots-${params.userId ?? ''}`}
      type="feeding-spots"
      params={params}
    />
  );
}
