'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세: 불러오기 경계(불러오는 중 · 오류 · 없음)
// 📍 이 파일: apps/admin/src/features/users/components/UserDetailPage.tsx
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — UserDetail.tsx, UserNotFound.tsx, 공지의 NoticeResource.tsx와 같은 방식
// 📚 근거 — 서버 `GET /users/:userId`: 없는 사용자는 404, 쿠키가 없으면 401
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 상세 정보를 불러오고 결과에 맞춰 화면을 나눠요.
//   불러오는 중 → 뼈대(Skeleton) / 401 → 로그인으로 / 404 → "찾을 수 없어요" / 그 밖의 오류 → 다시 시도
//   정지·해제 뒤 다시 불러오는 동안에는 이전 값을 그대로 보여 줘요(오류가 나도 화면을 내리지 않아요).
import { redirect } from 'next/navigation';

import { useGetUsersUserId } from '@gilnyang/api/admin';
import { ErrorState, Skeleton } from '@gilnyang/ui';

import type { UserListParams } from '../utils/user-params';
import * as styles from './UserDetail.css';
import { UserDetail } from './UserDetail';
import { UserNotFound } from './UserNotFound';

export function UserDetailPage({ userId, list }: { userId: number; list: UserListParams }) {
  const query = useGetUsersUserId(userId);

  if (query.isPending) return <UserDetailLoading />;
  if (query.isError && !query.data) {
    const status = query.error.response?.status;
    if (status === 401) redirect('/login');
    if (status === 404) return <UserNotFound list={list} />;
    return <ErrorState onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  }
  return query.data && <UserDetail user={query.data} list={list} />;
}

function UserDetailLoading() {
  return (
    <div aria-busy="true" className={styles.stack}>
      <Skeleton width="30%" height={32} />
      <Skeleton width="15%" height={18} />
      <div className={styles.columns}>
        <Skeleton height={500} radius="r4" />
        <Skeleton height={220} radius="r4" />
      </div>
    </div>
  );
}
