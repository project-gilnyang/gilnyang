'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 콘텐츠 목록: Orval 훅 조합
// 📍 이 파일: apps/admin/src/features/contents/hooks/useContents.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — components/ContentsPage.tsx, utils/content-params.ts, components/AdminListTable(E 공통 표)
// ══════════════════════════════════════════════════════════════
//
// 주소의 조건으로 `GET /contents/:type`을 부르고 공통 표의 상태로 바꾼다. 조건을 바꾸면 주소를 바꾼다.
import { useTransition } from 'react';
import { redirect, useRouter } from 'next/navigation';
import { keepPreviousData } from '@tanstack/react-query';

import { type AdminContentListItemDto, useGetContentsType } from '@gilnyang/api/admin';
import { ADMIN_PAGE_SIZE } from '@gilnyang/ui';

import type { AdminListState } from '@/components/AdminListTable';
import { type ContentListParams, type ContentType, contentListUrl } from '../utils/content-params';

export function useContents(type: ContentType, params: ContentListParams) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const { page, status, q, userId } = params;
  const query = useGetContentsType(
    type,
    { page, status, q, userId },
    // 탭을 바꿀 때 다른 종류의 이전 목록이 보이지 않게 같은 탭 안에서만 이전 값을 둔다.
    {
      query: {
        placeholderData: (previous, previousQuery) =>
          String(previousQuery?.queryKey[0]).endsWith(`/${type}`)
            ? keepPreviousData(previous)
            : undefined,
      },
    },
  );
  if (query.error?.response?.status === 401) redirect('/login');

  let state: AdminListState<AdminContentListItemDto>;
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

  /** `replace`는 뒤로 가기 기록을 쌓지 않는다(검색어 입력 중에 쓴다). */
  function go(next: Partial<ContentListParams>, mode: 'push' | 'replace') {
    startTransition(() => router[mode](contentListUrl(type, { ...params, ...next })));
  }

  function onPageChange(next: number) {
    if (state.status !== 'success' || state.fetching) return;
    const correcting = page > Math.max(1, Math.ceil(state.totalCount / ADMIN_PAGE_SIZE));
    go({ page: next }, correcting ? 'replace' : 'push');
  }

  return {
    state,
    onPageChange,
    onStatusChange: (next: ContentListParams['status']) => go({ status: next, page: 1 }, 'push'),
    onSearchChange: (next: string | undefined) => go({ q: next, page: 1 }, 'replace'),
  };
}
