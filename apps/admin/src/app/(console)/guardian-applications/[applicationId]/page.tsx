// 담당 E · A2-1. A3에서 페이지 번호 없이 들어오면 첫 페이지로 돌아간다.
import {
  GuardianApplicationDetailPage,
  GuardianApplicationNotFound,
  parseApplicationId,
  parseApplicationParams,
  applicationListUrl,
  type RawParams,
} from '@/features/guardian-applications';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ applicationId: string }>;
  searchParams: Promise<RawParams>;
}) {
  const [{ applicationId }, raw] = await Promise.all([params, searchParams]);
  const id = parseApplicationId(applicationId);
  const listHref = applicationListUrl(parseApplicationParams(raw));
  if (id === null) return <GuardianApplicationNotFound listHref={listHref} />;
  return <GuardianApplicationDetailPage key={id} id={id} listHref={listHref} />;
}
