// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 UI 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/page.tsx
// 🔨 상태: development 환경에서만 렌더링.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { UiPreviewClient } from './UiPreviewClient';

export default function UiPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <UiPreviewClient />;
}
