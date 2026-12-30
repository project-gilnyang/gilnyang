// 담당 E · A4-2 상세 및 A4-3 삭제
import {
  NoticeDetailPage,
  NoticeNotFound,
  parseNoticeId,
  parseNoticePage,
} from '@/features/notices';

export default async function Page({
  params,
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
  params: Promise<{ noticeId: string }>;
}) {
  const [{ noticeId }, { page }] = await Promise.all([params, searchParams]);
  const id = parseNoticeId(noticeId);
  const current = parseNoticePage(page);
  if (id === null) return <NoticeNotFound page={current} />;
  return <NoticeDetailPage noticeId={id} page={current} />;
}
