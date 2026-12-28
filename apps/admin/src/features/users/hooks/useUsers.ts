// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 목록: Orval 훅 조합
// 📍 이 파일: apps/admin/src/features/users/hooks/useUsers.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — components/UsersPage.tsx, utils/user-params.ts, components/AdminListTable(E 공통 표)
// 📚 근거 — 01 §7.2(`A3`), 07 §4(서버 상태는 TanStack Query), 공지의 useNotices.ts와 같은 방식
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 주소의 조건(`UserListParams`)으로 `GET /users`를 부르고, 공통 표가 쓰는 상태(`state`)로 바꿔 줘요.
//   - 필터·검색·페이지를 바꾸면 화면 대신 "주소"를 바꿔요(→ 주소가 바뀌면 이 훅이 새 조건으로 다시 불러요).
//   - 새 결과가 오는 동안 이전 목록을 그대로 두어(`keepPreviousData`) 화면이 깜빡이지 않아요.
import { useTransition } from 'react';
import { redirect, useRouter } from 'next/navigation';
import { keepPreviousData } from '@tanstack/react-query';

import { type AdminUserListItemDto, useGetUsers } from '@gilnyang/api/admin';
import { ADMIN_PAGE_SIZE } from '@gilnyang/ui';

import type { AdminListState } from '@/components/AdminListTable';
import { type UserListParams, userListUrl } from '../utils/user-params';

export function useUsers(params: UserListParams) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  //서버에 보낼 파라미터와 그값들 (쿼리)를 뽑는다 parmas, query
  const { page, role, status, q } = params;
  const query = useGetUsers(
    { page, role, status, q },
    //keepPreviousData: 요청한 데이터가 채워지기 전에 이전 값을 미리 채워놔 화면 깜빡임을 줄이는 역할
    //브라우저에 저장된 캐시를 사용함
    { query: { placeholderData: keepPreviousData } },
  );
  if (query.error?.response?.status === 401) redirect('/login'); // 401이면 로그인 화면으로

  let state: AdminListState<AdminUserListItemDto>;
  if (query.isError) {
    state = { status: 'error', onRetry: () => void query.refetch(), retrying: query.isFetching };
  } else if (query.isPending) {
    state = { status: 'loading' };
  } else {
    state = {
      status: 'success',
      rows: query.data.items,
      totalCount: query.data.totalCount,
      fetching: navigating || query.isPlaceholderData || query.isFetching,
    };
  }

  /** 조건을 바꿔 주소를 이동해요. `replace`는 뒤로 가기 기록을 쌓지 않아요(검색어 입력 중에 써요). */
  function go(next: Partial<UserListParams>, mode: 'push' | 'replace') {
    startTransition(() => router[mode](userListUrl({ ...params, ...next })));
  }

  /** 페이지 이동. 공통 표가 범위를 벗어난 페이지를 보정할 때는 기록을 쌓지 않고 바꿔요. */
  function onPageChange(next: number) {
    if (state.status !== 'success' || state.fetching) return;
    const correcting = page > Math.max(1, Math.ceil(state.totalCount / ADMIN_PAGE_SIZE));
    go({ page: next }, correcting ? 'replace' : 'push');
  }

  /** 역할·상태 칩을 눌렀을 때예요. 조건이 바뀌면 1페이지로 돌아가요. */
  function onFilterChange(next: Pick<UserListParams, 'role'> | Pick<UserListParams, 'status'>) {
    go({ ...next, page: 1 }, 'push');
  }

  /** 닉네임 검색어를 바꿨을 때예요. 입력할 때마다 기록이 쌓이지 않게 `replace`로 바꿔요. */
  function onSearchChange(nextQ: string | undefined) {
    go({ q: nextQ, page: 1 }, 'replace');
  }

  return { state, onPageChange, onFilterChange, onSearchChange };
}
