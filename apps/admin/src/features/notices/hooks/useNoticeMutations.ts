// 담당 E · A4. 목록과 단건은 서로 다른 orval 쿼리 키다. 사용자 공지 API는 호출하지 않는다.
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import {
  getGetNoticesIdQueryKey,
  getGetNoticesQueryKey,
  useDeleteNoticesId,
  usePatchNoticesId,
  usePostNotices,
  type PostNoticeDto,
} from '@gilnyang/api/admin';
import { noticeDetailUrl, noticeListUrl } from '../utils/notice-params';

// 오프라인 제출을 재연결 때까지 대기시키지 않고 요청 실패를 즉시 화면에 전달한다.
const noticeMutationOptions = { mutation: { networkMode: 'always' } } as const;

export function useSaveNotice(page: number, noticeId?: number) {
  const client = useQueryClient();
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const create = usePostNotices(noticeMutationOptions);
  const edit = usePatchNoticesId(noticeMutationOptions);

  async function save(data: PostNoticeDto) {
    const { id } =
      noticeId === undefined
        ? await create.mutateAsync({ data })
        : await edit.mutateAsync({ id: noticeId, data });

    void client.invalidateQueries({ queryKey: getGetNoticesQueryKey() });
    if (noticeId !== undefined) {
      const queryKey = getGetNoticesIdQueryKey(id);
      await client.cancelQueries({ queryKey, exact: true });
      // 재조회 전에도 수정 전 본문이 보이지 않도록 게시일·작성자를 보존하고 입력 두 칸만 반영한다.
      client.setQueryData(queryKey, (old) => old && { ...old, ...data });
      void client.invalidateQueries({ queryKey, exact: true, refetchType: 'none' });
    }
    startTransition(() => router.replace(noticeDetailUrl(id, noticeId === undefined ? 1 : page)));
  }

  return { save, pending: navigating || create.isPending || edit.isPending };
}

export function useDeleteNotice(id: number, page: number) {
  const client = useQueryClient();
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const deletion = useDeleteNoticesId(noticeMutationOptions);

  async function remove() {
    await deletion.mutateAsync({ id });
    const detail = { queryKey: getGetNoticesIdQueryKey(id), exact: true };
    await client.cancelQueries(detail);
    client.removeQueries(detail);
    void client.invalidateQueries({ queryKey: getGetNoticesQueryKey() });
    startTransition(() => router.replace(noticeListUrl(page)));
  }

  return { remove, pending: navigating || deletion.isPending };
}
