// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 개발 전용 LocationPicker 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/location-picker/page.tsx
// 🔨 상태: development 환경에서만 렌더링.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { LocationPickerPreviewClient } from './LocationPickerPreviewClient';

export default function LocationPickerPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <LocationPickerPreviewClient />;
}
