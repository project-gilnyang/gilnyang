// 담당 E · A7 운영자 초대 코드
import { useTransition } from 'react';
import { redirect, useRouter } from 'next/navigation';
import { keepPreviousData } from '@tanstack/react-query';
import { useGetInviteCodes, type AdminInviteCodeItemDto } from '@gilnyang/api/admin';
import type { AdminListState } from '@/components/AdminListTable';
import { listUrl, type ListParams } from '../utils/invite-code-params';

export function useInviteCodes(params: ListParams) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const query = useGetInviteCodes(params, { query: { placeholderData: keepPreviousData } });
  if (query.error?.response?.status === 401) redirect('/login');
  let state: AdminListState<AdminInviteCodeItemDto>;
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
  function navigate(next: ListParams, method: 'push' | 'replace') {
    startTransition(() => router[method](listUrl(next), { scroll: false }));
  }
  return { state, navigate };
}
