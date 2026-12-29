// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 프로필 수정 화면 조합 (`MY5`~`MY6`)
// 📍 이 파일: apps/web/src/features/users/components/ProfileEditPage.tsx
// 🔨 상태: 구현(2026-12-29) — API 연결(useProfileEdit) + 머리말 + 폼(ProfileEditForm). 불러오는 중·오류도 여기서 그려요.
// 🔗 협력 및 연결 — hooks/useProfileEdit.ts, ProfileEditForm.tsx
// 📚 근거 — 정책 01 §6.4
// ══════════════════════════════════════════════════════════════
'use client';

import { ChevronLeftIcon } from '@heroicons/react/24/outline';

import { ErrorState, Skeleton } from '@gilnyang/ui';

import { PROFILE_EDIT } from '../constants';
import { useProfileEdit } from '../hooks/useProfileEdit';
import * as styles from './ProfileEditPage.css';
import { ProfileEditForm } from './ProfileEditForm';

export function ProfileEditPage() {
  const { me, save, goBack } = useProfileEdit();
  const user = me.data;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button type="button" className={styles.backButton} aria-label="뒤로 가기" onClick={goBack}>
          <ChevronLeftIcon className={styles.backIcon} />
        </button>
        <h1 className={styles.title}>{PROFILE_EDIT.title}</h1>
      </header>

      {user ? (
        // 사진 업로더는 처음 값만 읽으므로 내 정보를 불러온 뒤에 그려요.
        <ProfileEditForm
          initialNickname={user.nickname}
          initialPhotoUrl={user.profileImageUrl}
          onSave={save}
        />
      ) : me.isError ? (
        <div className={styles.errorWrap}>
          <ErrorState onRetry={() => void me.refetch()} retrying={me.isFetching} />
        </div>
      ) : (
        <div className={styles.skeletonBody} aria-busy="true">
          <Skeleton variant="circle" width={96} height={96} />
          <div className={styles.skeletonField}>
            <Skeleton variant="text" width={48} height={16} />
            <Skeleton height={52} radius="r3" />
          </div>
        </div>
      )}
    </div>
  );
}
