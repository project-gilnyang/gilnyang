// 담당 E · A4 오프라인 확인 전용. 개발 환경에서만 샘플과 로컬 동작을 불러온다.
import { notFound } from 'next/navigation';

export default async function Page() {
  // notFound() 다음에 import를 두면 Turbopack이 운영 청크에도 샘플을 넣는다.
  if (process.env.NODE_ENV === 'development') {
    const { NoticesPreview } = await import('./NoticesPreview');
    return <NoticesPreview />;
  }
  notFound();
}
