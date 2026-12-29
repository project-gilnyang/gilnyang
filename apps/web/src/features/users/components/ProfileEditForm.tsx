// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 프로필 수정 폼 (`MY5` · `MY5-2` · `MY6` · `MY5-3`)
// 📍 이 파일: apps/web/src/features/users/components/ProfileEditForm.tsx
// 🔨 상태: 구현(2026-12-29) — API를 모르는 화면. 저장은 `onSave`로 부모(ProfileEditPage)에 맡겨요.
// 🔗 협력 및 연결 — B의 ProfilePhotoUploader(사진 시트 `MY5-1` 포함), E의 useCharLimit · Button · enqueueSnackbar,
//    profile-edit.ts(판단 함수), constants.ts(문구)
// 📚 근거 — 정책 01 §6.4(닉네임 2~10자 · 한글/영문/숫자/밑줄, 카운터 `N/10`, 저장은 사진 또는 닉네임이 바뀌었을 때만 활성)
// ══════════════════════════════════════════════════════════════
//
// 동작 요약
//   · 처음 값(닉네임·사진 유무)은 이 폼이 열릴 때의 값으로 고정해서 "바뀌었는지"를 비교해요.
//     (창으로 돌아올 때 내 정보를 다시 불러와도 입력 중인 값이 덮이지 않아요)
//   · 저장 요청에는 바뀐 필드만 담아요. 사진을 건드리지 않으면 사진 필드를 아예 보내지 않아요.
//   · 서버가 중복·금칙어로 거절하면(`MY6`) 입력창을 빨갛게 하고 문구를 바꿔요. 다시 입력하면 원래대로 돌아와요.
//   · 그 밖의 실패(`MY5-3`)는 부모가 스낵바를 띄워요. 입력은 그대로 남아요.
'use client';

import { useState, type SubmitEvent } from 'react';

import { ProfilePhotoUploader } from '@/components/PhotoUploader';
import { TEXT_LENGTH } from '@gilnyang/shared';
import { Button, enqueueSnackbar, useCharLimit } from '@gilnyang/ui';
import type { PatchMeProfileRequestDto } from '@gilnyang/api/user';

import { PROFILE_EDIT } from '../constants';
import {
  buildProfilePatch,
  canSaveProfile,
  checkNickname,
  toPhotoChange,
  type PhotoChange,
} from '../profile-edit';
import type { ProfileSaveResult } from '../hooks/useProfileEdit';
import * as styles from './ProfileEditPage.css';

export interface ProfileEditFormProps {
  /** 열 때의 닉네임. 바뀐 값만 보내려고 비교에 써요. */
  initialNickname: string;
  /** 열 때의 사진 서명 주소. 없으면 기본 이미지(🐱)예요. */
  initialPhotoUrl: string | null;
  /** 저장 요청. 결과로 'nickname-unavailable'이 오면 입력창을 빨갛게 해요. */
  onSave: (patch: PatchMeProfileRequestDto) => Promise<ProfileSaveResult>;
}

export function ProfileEditForm({
  initialNickname,
  initialPhotoUrl,
  onSave,
}: ProfileEditFormProps) {
  const hadPhoto = initialPhotoUrl !== null;
  const [nickname, setNickname] = useState(initialNickname);
  const [photoChange, setPhotoChange] = useState<PhotoChange>(undefined);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  const nicknameLimit = useCharLimit<HTMLInputElement>({
    max: TEXT_LENGTH.nickname.max,
    value: nickname,
    onChange: (value) => {
      setNickname(value);
      setUnavailable(false);
    },
  });

  const nicknameCheck = checkNickname(nickname);
  const patch = buildProfilePatch({ initialNickname, nickname, photoChange });
  const canSave = canSaveProfile({ nicknameCheck, patch, uploading, saving });

  // 서버가 거절했거나, 허용하지 않는 글자를 넣었을 때 빨갛게 해요. (글자 수가 모자란 건 입력 중이라 그대로 둬요)
  const invalid = unavailable || nicknameCheck === 'invalid-char';
  const helperText = unavailable ? PROFILE_EDIT.unavailable : PROFILE_EDIT.helper;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave) return;
    // 같은 닉네임으로 다시 저장해 또 거절돼도 다시 흔들리도록, 저장하는 동안은 오류 표시를 껐다가 결과로 다시 켜요.
    setUnavailable(false);
    setSaving(true);
    const result = await onSave(patch);
    // 성공하면 부모가 화면을 떠나므로 저장 중 표시를 그대로 둬서 버튼이 다시 켜지지 않게 해요.
    if (result === 'saved') return;
    setSaving(false);
    if (result === 'nickname-unavailable') setUnavailable(true);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.photoBlock}>
        <ProfilePhotoUploader
          // `GET /me`는 S3 키 없이 서명 주소만 줘서 주소만 넘겨요. (키가 없으면 업로더가 주소를 이름표로 써요)
          initialPhoto={initialPhotoUrl ? { url: initialPhotoUrl } : null}
          onChange={(key) => setPhotoChange(toPhotoChange(hadPhoto, key))}
          onUploadingChange={setUploading}
          onError={(message) => enqueueSnackbar(message)}
          disabled={saving}
        />
        <p className={styles.photoLabel}>{PROFILE_EDIT.photoLabel}</p>
      </div>

      <label className={styles.nicknameLabel} htmlFor="profile-nickname">
        {PROFILE_EDIT.nicknameLabel}
      </label>
      <div className={styles.inputWrap({ invalid })}>
        <input
          id="profile-nickname"
          className={styles.nicknameInput({ invalid })}
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={saving}
          aria-invalid={invalid || undefined}
          aria-describedby="profile-nickname-helper"
          {...nicknameLimit.inputProps}
        />
        <span className={styles.counter} aria-hidden="true">
          {nicknameLimit.count}/{nicknameLimit.max}
        </span>
      </div>
      <p
        id="profile-nickname-helper"
        className={styles.helper({ invalid })}
        role={unavailable ? 'alert' : undefined}
      >
        {helperText}
      </p>

      <div className={styles.saveWrap}>
        <Button type="submit" size="lg" fullWidth disabled={!canSave} loading={saving}>
          {PROFILE_EDIT.save}
        </Button>
      </div>
    </form>
  );
}
