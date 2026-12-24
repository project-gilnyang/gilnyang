// 담당 E · A4 목록 및 A4-4 빈 목록
import { redirect } from 'next/navigation';

import { NoticesPage, noticeListUrl, parseNoticePage } from '@/features/notices';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { page } = await searchParams;
  const current = parseNoticePage(page);
  if (page !== undefined && page !== String(current)) redirect(noticeListUrl(1));
  return <NoticesPage page={current} />;
}
