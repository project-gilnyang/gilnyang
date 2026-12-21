// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 개발 전용 PhotoUploader · ProfilePhotoUploader 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/photo-uploader/page.tsx
// 🔨 상태: development 환경에서만 렌더링.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { PhotoUploaderPreviewClient } from './PhotoUploaderPreviewClient';

export default function PhotoUploaderPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <PhotoUploaderPreviewClient />;
}
