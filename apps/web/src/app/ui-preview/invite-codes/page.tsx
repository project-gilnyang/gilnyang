// 담당 E · MY14·MY15 수호집사 초대 코드
import { notFound } from 'next/navigation';
export default async function Page() {
  if (process.env.NODE_ENV === 'development') {
    const { InviteCodesPreviewClient } = await import('./InviteCodesPreviewClient');
    return <InviteCodesPreviewClient />;
  }
  notFound();
}
