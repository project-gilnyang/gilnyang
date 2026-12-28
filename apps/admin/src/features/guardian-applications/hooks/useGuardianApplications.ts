// 담당 E · A2. 서버 접수순을 유지하고 최신 응답에서만 페이지 범위를 보정한다.
import { useTransition } from 'react';
import { redirect, useRouter } from 'next/navigation';
import { keepPreviousData } from '@tanstack/react-query';
import {
  useGetGuardianApplications,
  type AdminGuardianApplicationItemDto,
} from '@gilnyang/api/admin';
import { ADMIN_PAGE_SIZE } from '@gilnyang/ui';
import type { AdminListState } from '@/components/AdminListTable';
import { applicationListUrl } from '../utils/application-params';

export function useGuardianApplications(page: number) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const query = useGetGuardianApplications(
    { page },
    { query: { placeholderData: keepPreviousData } },
  );
  if (query.error?.response?.status === 401) redirect('/login');
  let state: AdminListState<AdminGuardianApplicationItemDto>;
  if (query.isError)
    state = { status: 'error', onRetry: () => void query.refetch(), retrying: query.isFetching };
  else if (query.isPending) state = { status: 'loading' };
  else
    state = {
      status: 'success',
      rows: query.data.items,
      totalCount: query.data.totalCount,
      fetching: navigating || query.isPlaceholderData || query.isFetching,
    };

  function onPageChange(next: number) {
    if (state.status !== 'success' || state.fetching) return;
    const correcting = page > Math.max(1, Math.ceil(state.totalCount / ADMIN_PAGE_SIZE));
    startTransition(() => {
      if (correcting) router.replace(applicationListUrl(next));
      else router.push(applicationListUrl(next));
    });
  }
  return { state, onPageChange };
}
