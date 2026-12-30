// 담당 E · A2 목록과 A2-2 빈 목록
import { redirect } from 'next/navigation';
import {
  GuardianApplicationsPage,
  applicationListUrl,
  parseApplicationParams,
  type RawParams,
} from '@/features/guardian-applications';

export default async function Page({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams;
  const current = parseApplicationParams(raw);
  if (raw.page !== undefined && raw.page !== String(current.page))
    redirect(applicationListUrl(current));
  return <GuardianApplicationsPage params={current} />;
}
