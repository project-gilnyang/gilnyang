// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 목록 (라우팅 페이지)
// 📍 이 파일: apps/admin/src/app/(console)/users/page.tsx
// 🔨 상태: 구현(2026-12-28) — Figma 목록 `645:757`, 빈 목록 `A3-6`
// 🔗 협력 및 연결 — features/users (UsersPage)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 주소의 `?role=&status=&q=&page=`를 해석해서 목록 화면에 넘겨요.
import { UsersPage, parseUserListParams } from '@/features/users';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <UsersPage params={parseUserListParams(await searchParams)} />;
}
