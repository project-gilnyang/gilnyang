// 👤 담당: C — NeighborhoodSearch 개발용 미리보기 (development에서만)
import { notFound } from 'next/navigation';

import { NeighborhoodSearchPreviewClient } from './NeighborhoodSearchPreviewClient';

export default function NeighborhoodSearchPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <NeighborhoodSearchPreviewClient />;
}
