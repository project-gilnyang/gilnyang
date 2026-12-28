// 담당 E · 실제 운영자 조회가 없는 개발 전용 경로. 샘플 import도 개발 분기 안에 둔다.
import { notFound } from 'next/navigation';

export default async function Page() {
  if (process.env.NODE_ENV === 'development') {
    const { GuardianApplicationsPreview } = await import('./GuardianApplicationsPreview');
    return <GuardianApplicationsPreview />;
  }
  notFound();
}
