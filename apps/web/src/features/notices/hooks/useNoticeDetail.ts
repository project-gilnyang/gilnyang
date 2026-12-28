import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetNoticesQueryKey,
  getGetNotificationsUnreadCountQueryKey,
  useGetNoticesId,
} from '@gilnyang/api/user';

// MY9-3 · 상세 GET이 읽음을 기록하므로 현재 진입 후 받은 결과에만 반응한다.
export function useNoticeDetail(id: number) {
  const client = useQueryClient();
  const query = useGetNoticesId(id, { query: { refetchOnMount: 'always' } });
  const { isFetchedAfterMount, isSuccess, dataUpdatedAt, error, errorUpdatedAt } = query;
  const missing = error?.response?.status === 404;
  const handledRef = useRef('');
  useEffect(() => {
    if (!isFetchedAfterMount || (!isSuccess && !missing)) return;
    const key = `${id}:${isSuccess ? 'read' : 'missing'}:${isSuccess ? dataUpdatedAt : errorUpdatedAt}`;
    if (handledRef.current === key) return;
    handledRef.current = key;
    void client.invalidateQueries({ queryKey: getGetNoticesQueryKey() });
    if (isSuccess)
      void client.invalidateQueries({ queryKey: getGetNotificationsUnreadCountQueryKey() });
  }, [client, id, isSuccess, missing, dataUpdatedAt, errorUpdatedAt, isFetchedAfterMount]);
  return query;
}
