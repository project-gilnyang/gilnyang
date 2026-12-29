// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 개발 전용 MY 홈 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/my-home/page.tsx
// 🔨 상태: development 환경에서만 렌더링. 실제 계정 · 승급 신청 API 없이 가짜 값으로 4가지 상태와 모달을 확인해요.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { MyHomePreviewClient } from './MyHomePreviewClient';

export default function MyHomePreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <MyHomePreviewClient />;
}
