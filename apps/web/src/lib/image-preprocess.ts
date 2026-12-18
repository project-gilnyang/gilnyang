// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 업로드 전 사진 검사 · 변환
// 📍 이 파일: apps/web/src/lib/image-preprocess.ts
// 🔨 상태: 구현 — PhotoUploader가 사용. 실제 HEIC 파일 변환은 브라우저에서 확인 필요.
// 🔗 협력 및 연결 — components/PhotoUploader, lib/upload-image.ts, @gilnyang/shared IMAGE_UPLOAD.
// 📚 근거 — 02 §6.1, 07 §4.6.
//
// 1) 형식 · 원본 용량 검사 → 2) HEIC면 JPG로 변환(heic2any, 이때만 불러옴)
// → 3) 긴 변 2048px · JPG로 다시 저장(browser-image-compression). 다시 저장하면 EXIF(위치 정보)가 빠진다.
import { IMAGE_UPLOAD } from '@gilnyang/shared';

export type ImageCheckResult = 'ok' | 'unsupported' | 'tooLarge';

/** 일부 브라우저는 HEIC 파일의 type을 비우거나 다르게 줘서 확장자도 함께 본다. */
function isHeic(file: File): boolean {
  return file.type === 'image/heic' || /\.heic$/i.test(file.name);
}

/** 받을 수 있는 사진인지 검사한다(형식 → 원본 용량 순서, 07 §4.6). */
export function checkImageFile(file: File): ImageCheckResult {
  const allowed: readonly string[] = IMAGE_UPLOAD.allowedMimeTypes;
  if (!allowed.includes(file.type) && !isHeic(file)) return 'unsupported';
  if (file.size > IMAGE_UPLOAD.maxOriginalBytes) return 'tooLarge';
  return 'ok';
}

/** 업로드할 JPG 파일로 바꾼다. 검사(`checkImageFile`)를 통과한 파일만 넣는다. */
export async function preprocessImage(file: File): Promise<File> {
  let source = file;

  if (isHeic(file)) {
    const { default: heic2any } = await import('heic2any');
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    if (!blob) throw new Error('HEIC 변환 결과가 비어 있어요.');
    source = new File([blob], file.name.replace(/\.heic$/i, '.jpg'), { type: 'image/jpeg' });
  }

  const { default: imageCompression } = await import('browser-image-compression');
  const compressed = await imageCompression(source, {
    maxWidthOrHeight: IMAGE_UPLOAD.resizeLongEdgePx,
    fileType: 'image/jpeg',
    initialQuality: 0.85,
    // 웹 워커를 켜면 라이브러리가 외부 CDN(jsdelivr)에서 코드를 받아 온다. 외부 의존을 피하려고 끈다.
    useWebWorker: false,
  });
  // 압축 결과에는 파일 이름이 빠져 있어(`blob`) 원래 이름에 `.jpg`를 붙여 다시 담는다.
  const jpgName = `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`;
  return new File([compressed], jpgName, { type: 'image/jpeg' });
}
