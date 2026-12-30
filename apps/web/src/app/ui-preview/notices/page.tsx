import { notFound } from 'next/navigation';

export default async function Page() {
  if (process.env.NODE_ENV === 'development') {
    const { NoticesPreviewClient } = await import('./NoticesPreviewClient');
    return <NoticesPreviewClient />;
  }
  notFound();
}
