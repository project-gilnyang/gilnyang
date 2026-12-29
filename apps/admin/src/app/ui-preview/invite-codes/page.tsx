// 담당 E · A7 운영자 초대 코드
import { notFound } from 'next/navigation';
export default async function Page() {
  if (process.env.NODE_ENV === 'development') {
    const { InviteCodesPreview } = await import('./InviteCodesPreview');
    return <InviteCodesPreview />;
  }
  notFound();
}
