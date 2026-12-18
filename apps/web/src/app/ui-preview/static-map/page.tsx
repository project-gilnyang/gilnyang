// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 개발 전용 StaticMap 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/static-map/page.tsx
// 🔨 상태: development 환경에서만 렌더링.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { StaticMapPreviewClient } from './StaticMapPreviewClient';

export default function StaticMapPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <StaticMapPreviewClient />;
}
