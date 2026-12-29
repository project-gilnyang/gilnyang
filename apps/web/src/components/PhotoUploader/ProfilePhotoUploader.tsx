// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 프로필 사진 업로더 (A 프로필 수정 `MY5` · 시트 `MY5-1`)
// 📍 이 파일: apps/web/src/components/PhotoUploader/ProfilePhotoUploader.tsx
// 🔨 상태: 구현 — 진짜 서버 · S3는 미확인.
// 🔗 협력 및 연결 — usePhotoUpload.ts(검사 · 변환 · 업로드), @gilnyang/ui BottomSheet · Button(E).
// 📚 근거 — 01 §6.4(카메라 배지 → 시트 → 1장, 원형 가운데 채우기 · 자르기 없음), 02 §6.1, 07 §4.6.
//   Figma `MY5`(360:590) · `MY5-1`(352:587).
//
// - 아바타를 누르면 시트 `MY5-1`이 열린다: `사진 선택하기` · `기본 이미지로 바꾸기` · `취소`.
// - 새 사진은 올라간 뒤에 기존 사진을 바꾼다. 실패하면 기존 사진이 남고 `onError`로 알린다.
// - 업로드 중에는 원 위에 스피너를 보여 준다(시안에 없는 상태라 격자형 스피너를 따름).
'use client';

import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import { CameraIcon } from '@heroicons/react/24/solid';

import { BottomSheet, Button } from '@gilnyang/ui';

import * as s from './ProfilePhotoUploader.css';
import { PHOTO_ACCEPT, usePhotoUpload } from './usePhotoUpload'; //A: ExistingPhoto 타입을 사용하지 않아 지웠습니다

export interface ProfilePhotoUploaderProps {
  /** 지금 프로필 사진. 없으면 기본 이미지 🐱. 처음 그릴 때만 읽는다
   * A: `key`를 옵셔널로 변경했습니다. `GET /me`가 S3 키 없이 서명 URL만 줘서, 없으면 url을 키 이름표로 씁니다
   */
  initialPhoto?: { key?: string; url: string } | null;
  /** 사진이 바뀌면 새 S3 키, `기본 이미지로 바꾸기`면 `null` */
  onChange: (key: string | null) => void;
  /** 업로드 중이면 true. `저장` 버튼 비활성에 쓴다 */
  onUploadingChange?: (uploading: boolean) => void;
  /** 스낵바로 보여 줄 문구 */
  onError: (message: string) => void;
  /** 사진 바꾸기를 막는다 (예: 저장 중) */
  disabled?: boolean;
}

/**
 * 원형 아바타 + 카메라 배지로 프로필 사진을 바꾸는 컴포넌트입니다. 시트 `MY5-1`을 포함합니다.
 *
 * @example 프로필 수정 (`MY5`)
 * ```tsx
 * <ProfilePhotoUploader
 *   initialPhoto={me.profileImageUrl ? { url: me.profileImageUrl } : null} // `GET /me`는 키 없이 서명 URL만 줘요
 *   onChange={(key) => setValue('profileImageKey', key, { shouldDirty: true })}
 *   onUploadingChange={setUploading}
 *   onError={showSnackbar}
 * />
 * <p>프로필 사진</p>
 * ```
 */
export function ProfilePhotoUploader({
  initialPhoto,
  onChange,
  onUploadingChange,
  onError,
  disabled = false,
}: ProfilePhotoUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { items, uploading, select, clear } = usePhotoUpload({
    maxCount: 1,
    purpose: 'PROFILE',
    //A: `GET /me`는 키 없이 서명 주소만 줘서, 키가 없으면 주소를 이름표로 쓴다(비어 있으면 삭제를 알아채지 못함)
    initialPhotos: initialPhoto
      ? [{ ...initialPhoto, key: initialPhoto.key ?? initialPhoto.url }]
      : undefined,
    onChange: (keys) => onChange(keys[0] ?? null),
    onUploadingChange,
    onError,
  });

  const current = items.find((item) => item.status === 'done');

  const pickPhoto = () => {
    // 사용자 동작(클릭) 안에서 파일 창을 연 뒤 시트를 닫는다.
    inputRef.current?.click();
    setSheetOpen(false);
  };

  const resetToDefault = () => {
    clear();
    setSheetOpen(false);
  };

  return (
    <div className={s.root}>
      <input
        ref={inputRef}
        id={inputId}
        className={s.hiddenInput}
        type="file"
        accept={PHOTO_ACCEPT}
        disabled={disabled || uploading}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          select(event.currentTarget.files, { replace: true });
          // 같은 사진을 다시 고를 수 있게 비운다.
          event.currentTarget.value = '';
        }}
      />
      <button
        type="button"
        className={s.avatarButton}
        disabled={disabled || uploading}
        aria-label="프로필 사진 바꾸기"
        aria-busy={uploading || undefined}
        onClick={() => setSheetOpen(true)}
      >
        {current ? (
          // blob: · 서명 URL은 곧 사라지는 주소라 최적화하지 않는다 (02 §6.1)
          <Image
            src={current.previewUrl}
            alt="프로필 사진"
            fill
            sizes="96px"
            unoptimized
            className={s.photo}
          />
        ) : (
          <span className={s.defaultEmoji} aria-hidden="true">
            🐱
          </span>
        )}
        {uploading && (
          <span className={s.uploadingOverlay} aria-hidden="true">
            <span className={s.spinner}>
              <Image src="/icons/spinner.svg" alt="" width={24} height={23.4192} unoptimized />
            </span>
          </span>
        )}
      </button>
      <span className={s.badge} aria-hidden="true">
        <CameraIcon className={s.badgeIcon} />
      </span>

      <BottomSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="프로필 사진"
        footer={
          <Button variant="secondary" fullWidth onClick={() => setSheetOpen(false)}>
            취소
          </Button>
        }
      >
        <ul className={s.sheetList}>
          <li>
            <button type="button" className={s.sheetItem} onClick={pickPhoto}>
              사진 선택하기
            </button>
          </li>
          <li>
            <button
              type="button"
              className={s.sheetItem}
              disabled={!current}
              onClick={resetToDefault}
            >
              기본 이미지로 바꾸기
            </button>
          </li>
        </ul>
      </BottomSheet>
    </div>
  );
}
