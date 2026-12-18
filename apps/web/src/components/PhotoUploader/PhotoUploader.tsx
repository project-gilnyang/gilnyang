// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공용 사진 업로더 (C 밥자리 · D 승급 B 증빙)
// 📍 이 파일: apps/web/src/components/PhotoUploader/PhotoUploader.tsx
// 🔨 상태: 구현 — 가짜 업로드 서버로 브라우저 확인(2026-12-18). 진짜 서버 · S3는 미확인.
// 🔗 협력 및 연결 — usePhotoUpload.ts(검사 · 변환 · 업로드), PhotoUploader.css.ts. 프로필은 ProfilePhotoUploader.
// 📚 근거 — 02 §6.1, 03 §6.5, 04 승급 B 증빙, 07 §4.6. Figma `311:428`(밥자리).
//
// 카메라 타일 + 사진 타일 격자. 사진마다 업로드 중 스피너, 실패하면 목록에서 빠진다(규칙은 usePhotoUpload.ts).
'use client';

import { useId, useRef } from 'react';
import Image from 'next/image';
import { CameraIcon, XMarkIcon } from '@heroicons/react/24/solid';

import type { UploadPurpose } from '@/lib/upload-image';

import spinnerSrc from './assets/spinner.svg';
import * as s from './PhotoUploader.css';
import { PHOTO_ACCEPT, usePhotoUpload, type ExistingPhoto } from './usePhotoUpload';

export interface PhotoUploaderProps {
  /** 최대 장수. 승급 B 증빙 5 · 밥자리 3 (프로필은 ProfilePhotoUploader) */
  maxCount: number;
  /** 업로드 용도. 서버 저장 경로가 달라진다 */
  purpose?: UploadPurpose;
  /** 첫 장에 `대표` 표시 (밥자리) */
  showRepresentative?: boolean;
  /** 이미 올린 사진 (수정 화면). 처음 그릴 때만 읽는다 */
  initialPhotos?: ExistingPhoto[];
  /** 업로드가 끝난 사진의 S3 키 목록(화면 순서) */
  onChange: (keys: string[]) => void;
  /** 업로드 중인 사진이 있으면 true. 제출 버튼 비활성에 쓴다 */
  onUploadingChange?: (uploading: boolean) => void;
  /** 스낵바로 보여 줄 문구 */
  onError: (message: string) => void;
  /** 사진 추가 · 삭제를 막는다 (예: 제출 중) */
  disabled?: boolean;
}

/**
 * 사진 여러 장을 골라 검사 · 변환 · 업로드하고 S3 키를 알려 주는 컴포넌트입니다.
 *
 * @example 밥자리 등록 (최대 3장, 첫 장 대표)
 * ```tsx
 * <PhotoUploader
 *   maxCount={3}
 *   purpose="FEEDING_SPOT"
 *   showRepresentative
 *   onChange={(keys) => setValue('photoKeys', keys)}
 *   onUploadingChange={setUploading}
 *   onError={showSnackbar}
 * />
 * <Button disabled={uploading}>등록하기</Button>
 * ```
 */
export function PhotoUploader({
  maxCount,
  purpose,
  showRepresentative = false,
  initialPhotos,
  onChange,
  onUploadingChange,
  onError,
  disabled = false,
}: PhotoUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const { items, isFull, select, remove } = usePhotoUpload({
    maxCount,
    purpose,
    initialPhotos,
    onChange,
    onUploadingChange,
    onError,
  });

  return (
    <ul className={s.list}>
      <li>
        <input
          ref={inputRef}
          id={inputId}
          className={s.hiddenInput}
          type="file"
          accept={PHOTO_ACCEPT}
          multiple={maxCount > 1}
          disabled={disabled || isFull}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            select(event.currentTarget.files);
            // 같은 사진을 다시 고를 수 있게 비운다.
            event.currentTarget.value = '';
          }}
        />
        <button
          type="button"
          className={s.addTile}
          disabled={disabled || isFull}
          aria-label={`사진 추가 (${items.length}/${maxCount})`}
          onClick={() => inputRef.current?.click()}
        >
          <CameraIcon className={s.cameraIcon} aria-hidden="true" />
          <span className={s.count} aria-hidden="true">
            {items.length}/{maxCount}
          </span>
        </button>
      </li>

      {items.map((item, index) =>
        item.status === 'uploading' ? (
          <li key={item.id} className={s.thumb} aria-busy="true" aria-label="사진 올리는 중">
            <span className={s.spinner} aria-hidden="true">
              <Image src={spinnerSrc} alt="" width={24} height={23.4192} unoptimized />
            </span>
          </li>
        ) : (
          <li key={item.id} className={s.thumb}>
            {/* blob: · 서명 URL은 곧 사라지는 주소라 최적화하지 않는다 (02 §6.1) */}
            <Image
              src={item.previewUrl}
              alt={`올린 사진 ${index + 1}`}
              fill
              sizes="80px"
              unoptimized
              className={s.thumbImage}
            />
            {showRepresentative && index === 0 && <span className={s.representative}>대표</span>}
            <button
              type="button"
              className={s.removeButton}
              disabled={disabled}
              aria-label={`사진 ${index + 1} 삭제`}
              onClick={() => remove(item.id)}
            >
              <XMarkIcon className={s.removeIcon} aria-hidden="true" />
            </button>
          </li>
        ),
      )}
    </ul>
  );
}
