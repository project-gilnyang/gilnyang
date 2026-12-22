// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 상태 화면 · useCharLimit 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/states/page.tsx
// 🔨 상태: development 환경에서만 렌더링.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { StatesPreviewClient } from './StatesPreviewClient';

export default function StatesPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <StatesPreviewClient />;
}
