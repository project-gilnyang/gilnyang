// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 개발 전용 CatCard 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/cat-card/page.tsx
// 🔨 상태: development 환경에서만 렌더링.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { CatCardPreviewClient } from './CatCardPreviewClient';

export default function CatCardPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <CatCardPreviewClient />;
}
