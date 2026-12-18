// ══════════════════════════════════════════════════════════════
// 👤 담당: B — PhotoUploader 공개 export
// 📍 이 파일: apps/web/src/components/PhotoUploader/index.ts
// 🔗 협력 및 연결 — PhotoUploader.tsx(밥자리 · 증빙 격자), ProfilePhotoUploader.tsx(프로필 원형 + 시트).
//   사용: `import { PhotoUploader, ProfilePhotoUploader } from '@/components/PhotoUploader';`
// ══════════════════════════════════════════════════════════════
export { PhotoUploader } from './PhotoUploader';
export type { PhotoUploaderProps } from './PhotoUploader';
export { ProfilePhotoUploader } from './ProfilePhotoUploader';
export type { ProfilePhotoUploaderProps } from './ProfilePhotoUploader';
export { PHOTO_UPLOADER_MESSAGES } from './usePhotoUpload';
export type { ExistingPhoto } from './usePhotoUpload';
export type { UploadPurpose } from '@/lib/upload-image';
