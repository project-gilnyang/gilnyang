import { useInfiniteQuery } from '@tanstack/react-query';
import { getGetNoticesQueryKey, getNotices } from '@gilnyang/api/user';

// 단일 페이지와 무한 목록은 별도의 캐시를 쓰고 동일한 접두사로 갱신한다.
export function useNotices() {
  return useInfiniteQuery({
    queryKey: [...getGetNoticesQueryKey(), 'infinite'],
    queryFn: ({ pageParam, signal }) =>
      getNotices({ cursor: pageParam, limit: 20 }, undefined, signal),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}
