'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 탭 목록 훅
// 📍 이 파일: apps/web/src/features/cats/hooks/useCats.ts
// 🔨 상태: 구현 — 내가 등록한 고양이를 커서로 이어 받는 무한 스크롤.
// 📚 근거 — 02 §6.15.
// ══════════════════════════════════════════════════════════════
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';

import { getCatsMine, getGetCatsMineQueryKey, type GetCatsMineSort } from '@gilnyang/api/user';

export function useMyCats(sort: GetCatsMineSort, enabled = true) {
  return useInfiniteQuery({
    // 앞부분을 Orval 키와 같게 두어 수정 · 삭제의 목록 갱신(invalidate)이 여기에도 적용된다.
    // 'infinite'는 useGetCatsMine(한 페이지)와 캐시가 섞이지 않게 한다.
    queryKey: [...getGetCatsMineQueryKey(), 'infinite', sort],
    queryFn: ({ pageParam, signal }) => getCatsMine({ sort, cursor: pageParam }, undefined, signal),
    enabled,
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // 정렬을 바꿀 때 화면이 비지 않게 새 목록이 올 때까지 이전 목록을 보여 준다.
    placeholderData: keepPreviousData,
  });
}
