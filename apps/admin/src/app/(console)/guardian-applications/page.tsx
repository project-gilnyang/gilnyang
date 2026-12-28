// 담당 E · A2 목록과 A2-2 빈 목록
import { redirect } from 'next/navigation';
import {
  GuardianApplicationsPage,
  applicationListUrl,
  parseApplicationPage,
} from '@/features/guardian-applications';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { page } = await searchParams;
  const current = parseApplicationPage(page);
  if (page !== undefined && page !== String(current)) redirect(applicationListUrl(1));
  return <GuardianApplicationsPage page={current} />;
}
