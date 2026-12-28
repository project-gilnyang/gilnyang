// 담당 E · MY9-3. 실제 상세 화면을 열기 전에 읽음 요청을 보내지 않는다.
import { NoticeDetailPage, NoticeNotFound, parseNoticeId } from '@/features/notices';

export default async function Page({ params }: { params: Promise<{ noticeId: string }> }) {
  const id = parseNoticeId((await params).noticeId);
  return id === null ? <NoticeNotFound /> : <NoticeDetailPage id={id} key={id} />;
}
