// 담당 E · A4 목록. 공통 표가 최신 totalCount로 계산한 보정만 방문 기록을 대체한다.
import { useTransition } from 'react';
import { redirect, useRouter } from 'next/navigation';
import { keepPreviousData } from '@tanstack/react-query';

import { type AdminNoticeItemDto, useGetNotices } from '@gilnyang/api/admin';
import { ADMIN_PAGE_SIZE } from '@gilnyang/ui';
import type { AdminListState } from '@/components/AdminListTable';
import { noticeListUrl } from '../utils/notice-params';

export function useNotices(page: number) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const query = useGetNotices({ page }, { query: { placeholderData: keepPreviousData } });
  if (query.error?.response?.status === 401) redirect('/login');

  let state: AdminListState<AdminNoticeItemDto>;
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

  function onPageChange(next: number) {
    if (state.status !== 'success' || state.fetching) return;
    const correcting = page > Math.max(1, Math.ceil(state.totalCount / ADMIN_PAGE_SIZE));
    startTransition(() => {
      if (correcting) router.replace(noticeListUrl(next));
      else router.push(noticeListUrl(next));
    });
  }

  return { state, onPageChange };
}
