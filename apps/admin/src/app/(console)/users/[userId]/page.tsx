// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세 (라우팅 페이지)
// 📍 이 파일: apps/admin/src/app/(console)/users/[userId]/page.tsx
// 🔨 상태: 구현(2026-12-28) — Figma `A3-1` `645:906` · `A3-2` `645:971` · `A3-3` `650:755` · `A3-4` `650:826` · `A3-5` `653:730`
// 🔗 협력 및 연결 — features/users (UserDetailPage, UserNotFound)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 주소의 `:userId`(숫자가 아니면 "찾을 수 없어요")와 목록에서 넘어온 조건을 해석해서 상세 화면에 넘겨요.
import { UserDetailPage, UserNotFound, parseUserId, parseUserListParams } from '@/features/users';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ userId }, query] = await Promise.all([params, searchParams]);
  const list = parseUserListParams(query);
  const id = parseUserId(userId);
  if (id === null) return <UserNotFound list={list} />;
  return <UserDetailPage userId={id} list={list} />;
}
