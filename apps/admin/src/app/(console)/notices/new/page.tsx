// 담당 E · A4-1 작성
import { NoticeEditorPage, parseNoticePage } from '@/features/notices';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  return <NoticeEditorPage page={parseNoticePage((await searchParams).page)} />;
}
