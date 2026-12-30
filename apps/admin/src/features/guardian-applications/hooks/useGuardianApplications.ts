// 담당 E · A2. 서버 접수순을 유지하고 최신 응답에서만 페이지 범위를 보정한다.
import { useTransition } from 'react';
import { redirect, useRouter } from 'next/navigation';
import { keepPreviousData } from '@tanstack/react-query';
import {
  useGetGuardianApplications,
  type AdminGuardianApplicationItemDto,
} from '@gilnyang/api/admin';

import type { AdminListState } from '@/components/AdminListTable';
import { applicationListUrl, type ListParams, type Navigate } from '../utils/application-params';

export function useGuardianApplications(params: ListParams) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const query = useGetGuardianApplications(params, {
    query: { placeholderData: keepPreviousData },
  });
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

  const navigate: Navigate = (next, method) => {
    startTransition(() => router[method](applicationListUrl(next), { scroll: false }));
  };
  return { state, navigate, pendingCount: query.data?.pendingCount };
}
