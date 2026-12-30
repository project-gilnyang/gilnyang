// 담당 E · A7 운영자 초대 코드
import { InviteCodesPage, parseParams } from '@/features/invite-codes';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <InviteCodesPage params={parseParams(await searchParams)} />;
}
