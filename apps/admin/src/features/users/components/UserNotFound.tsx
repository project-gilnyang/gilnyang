'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세: 찾을 수 없음
// 📍 이 파일: apps/admin/src/features/users/components/UserNotFound.tsx
// 🔨 상태: 구현(2026-12-28) — 문구는 공지의 NoticeNotFound(사용자 앱 `NotFoundPage`와 같은 문구)와 같아요
// 🔗 협력 및 연결 — UserDetailPage.tsx, app/(console)/users/[userId]/page.tsx
// ══════════════════════════════════════════════════════════════
import { useRouter } from 'next/navigation';

import { Button } from '@gilnyang/ui';

import { type UserListParams, userListUrl } from '../utils/user-params';
import * as styles from './UserDetail.css';
import * as pageStyles from './UsersPage.css';

export function UserNotFound({ list }: { list: UserListParams }) {
  const router = useRouter();
  return (
    <section className={styles.notFound}>
      <h1 className={pageStyles.title}>페이지를 찾을 수 없어요</h1>
      <p className={pageStyles.subtitle}>주소가 바뀌었거나 볼 수 없는 페이지예요</p>
      <Button appearance="admin" size="md" onClick={() => router.replace(userListUrl(list))}>
        목록으로
      </Button>
    </section>
  );
}
