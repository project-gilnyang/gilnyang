// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 사진 검사 · 변환 · 업로드 상태 (PhotoUploader · ProfilePhotoUploader 공용)
// 📍 이 파일: apps/web/src/components/PhotoUploader/usePhotoUpload.ts
// 🔨 상태: 구현 — 가짜 업로드 서버로 브라우저 확인(2026-12-18). 진짜 서버 · S3는 미확인.
// 🔗 협력 및 연결 — PhotoUploader.tsx, ProfilePhotoUploader.tsx, lib/image-preprocess.ts, lib/upload-image.ts.
// 📚 근거 — 02 §6.1, 07 §4.6.
//
// 규칙
// - 받을 수 없는 사진(형식 · 원본 20MB 초과)은 먼저 빼고 `onError`로 알린다(오류 종류마다 한 번).
// - 남은 사진이 최대 장수를 넘으면 앞에서부터 남은 자리만큼만, 안내 없이 받는다.
// - 업로드 중에는 `onUploadingChange(true)`로 제출 버튼을 막게 한다.
// - 업로드에 실패한 사진은 목록에서 빼고 `onError`로 알린다.
// - `replace`로 고르면(프로필) 새 사진이 올라간 뒤에 기존 사진을 바꾼다. 실패하면 기존 사진이 남는다.
// TODO(E): `Snackbar`가 `@gilnyang/ui`에서 export되면 화면이 `onError` 문구를 스낵바로 보여 준다.
'use client';

import { useEffect, useRef, useState } from 'react';

import { checkImageFile, preprocessImage } from '@/lib/image-preprocess';
import { uploadImage, type UploadPurpose } from '@/lib/upload-image';

/** 정책 02 §6.1 · 07 §4.6 문구 */
export const PHOTO_UPLOADER_MESSAGES = {
  unsupported: '지원하지 않는 사진 형식이에요. 다른 사진을 골라 주세요.',
  tooLarge: '사진 용량이 너무 커요. 다른 사진을 골라 주세요.',
  uploadFailed: '사진을 올리지 못했어요. 다시 시도해 주세요.',
} as const;

/** `<input type="file">`의 accept 값. HEIC는 type이 비어 오는 브라우저가 있어 확장자도 넣는다 */
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,.heic';

/** 수정 화면에서 이미 올린 사진. `url`은 서명 URL(곧 만료) */
export interface ExistingPhoto {
  key: string;
  url: string;
}

export type PhotoItem =
  | { id: string; status: 'uploading' }
  | { id: string; status: 'done'; key: string; previewUrl: string };

export interface UsePhotoUploadOptions {
  maxCount: number;
  purpose?: UploadPurpose;
  initialPhotos?: ExistingPhoto[];
  onChange: (keys: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  onError: (message: string) => void;
}

let nextId = 0;
const createId = () => `photo-${(nextId += 1)}`;

export function usePhotoUpload({
  maxCount,
  purpose,
  initialPhotos,
  onChange,
  onUploadingChange,
  onError,
}: UsePhotoUploadOptions) {
  const [items, setItems] = useState<PhotoItem[]>(() =>
    (initialPhotos ?? []).slice(0, maxCount).map((photo) => ({
      id: createId(),
      status: 'done',
      key: photo.key,
      previewUrl: photo.url,
    })),
  );

  // 콜백은 최신 것을 쓰되, 바뀌었다고 알림을 다시 보내지 않도록 ref에 둔다.
  const callbacksRef = useRef({ onChange, onUploadingChange, onError });
  useEffect(() => {
    callbacksRef.current = { onChange, onUploadingChange, onError };
  });

  // 이 훅이 만든 미리보기 주소(blob:)는 지우거나 화면을 떠날 때 해제한다.
  const objectUrlsRef = useRef(new Set<string>());
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const releasePreview = (item: PhotoItem) => {
    if (item.status === 'done' && objectUrlsRef.current.has(item.previewUrl)) {
      URL.revokeObjectURL(item.previewUrl);
      objectUrlsRef.current.delete(item.previewUrl);
    }
  };

  const doneKeysSignature = items
    .flatMap((item) => (item.status === 'done' ? [item.key] : []))
    .join('\n');
  const uploading = items.some((item) => item.status === 'uploading');
  // 마지막으로 알린 값. 처음 값(이미 올린 사진)과 같으면 알리지 않는다.
  // (개발 모드에서 effect가 두 번 실행돼도 값이 같으면 다시 알리지 않게 값으로 비교한다)
  const reportedKeysRef = useRef(doneKeysSignature);
  const reportedUploadingRef = useRef(false);

  useEffect(() => {
    if (reportedKeysRef.current === doneKeysSignature) return;
    reportedKeysRef.current = doneKeysSignature;
    callbacksRef.current.onChange(doneKeysSignature ? doneKeysSignature.split('\n') : []);
  }, [doneKeysSignature]);

  useEffect(() => {
    if (reportedUploadingRef.current === uploading) return;
    reportedUploadingRef.current = uploading;
    callbacksRef.current.onUploadingChange?.(uploading);
  }, [uploading]);

  const startUpload = async (id: string, file: File, replace: boolean) => {
    try {
      const prepared = await preprocessImage(file);
      const key = await uploadImage(prepared, purpose);
      const previewUrl = URL.createObjectURL(prepared);
      objectUrlsRef.current.add(previewUrl);
      setItems((prev) =>
        prev.flatMap((item): PhotoItem[] => {
          if (item.id === id) return [{ id, status: 'done', key, previewUrl }];
          // 바꾸기: 새 사진이 올라간 뒤에 기존 사진을 뺀다.
          if (replace && item.status === 'done') {
            releasePreview(item);
            return [];
          }
          return [item];
        }),
      );
    } catch {
      setItems((prev) => prev.filter((item) => item.id !== id));
      callbacksRef.current.onError(PHOTO_UPLOADER_MESSAGES.uploadFailed);
    }
  };

  /** 고른 파일을 검사하고 올린다. `replace`면 기존 사진 자리를 비우지 않고 바꾼다(프로필). */
  const select = (files: FileList | File[] | null, { replace = false } = {}) => {
    if (!files || files.length === 0) return;
    // 1) 받을 수 없는 사진을 먼저 뺀다. 잘못된 파일이 자리를 차지하지 않게 하기 위해서다.
    const valid: File[] = [];
    const errors = new Set<string>();
    for (const file of Array.from(files)) {
      const result = checkImageFile(file);
      if (result === 'ok') valid.push(file);
      else errors.add(PHOTO_UPLOADER_MESSAGES[result]);
    }
    // 오류 종류마다 한 번씩만 알린다.
    errors.forEach((message) => callbacksRef.current.onError(message));

    // 2) 남은 사진 중 앞에서부터 남은 자리만큼만, 안내 없이 (정책 02 §6.1)
    const remaining = replace ? maxCount : Math.max(maxCount - items.length, 0);
    const accepted = valid.slice(0, remaining).map((file) => ({ id: createId(), file }));
    if (accepted.length === 0) return;

    setItems((prev) => [
      ...prev,
      ...accepted.map(({ id }): PhotoItem => ({ id, status: 'uploading' })),
    ]);
    accepted.forEach(({ id, file }) => void startUpload(id, file, replace));
  };

  /** 사진 1장을 뺀다. */
  const remove = (id: string) => {
    setItems((prev) =>
      prev.filter((item) => {
        if (item.id !== id) return true;
        releasePreview(item);
        return false;
      }),
    );
  };

  /** 올린 사진을 모두 뺀다(업로드 중인 사진은 그대로). 프로필 `기본 이미지로 바꾸기`에 쓴다. */
  const clear = () => {
    setItems((prev) =>
      prev.filter((item) => {
        if (item.status !== 'done') return true;
        releasePreview(item);
        return false;
      }),
    );
  };

  return {
    items,
    uploading,
    isFull: items.length >= maxCount,
    select,
    remove,
    clear,
  };
}
