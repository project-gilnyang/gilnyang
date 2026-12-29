// 담당 E · A7 운영자 초대 코드
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetInviteCodesQueryKey,
  usePostInviteCodesBatch,
  usePostInviteCodesIdRevoke,
  type PostAdminInviteCodesBatchDto,
} from '@gilnyang/api/admin';

// 네트워크 단절 시 발급·폐기 요청이 대기열에 남지 않게 한다.
const options = { mutation: { networkMode: 'always', retry: false } } as const;
export function useInviteCodeMutations() {
  const router = useRouter();
  const client = useQueryClient();
  const batch = usePostInviteCodesBatch(options);
  const revoke = usePostInviteCodesIdRevoke(options);
  return {
    onIssue: async (data: PostAdminInviteCodesBatchDto) =>
      (await batch.mutateAsync({ data })).count,
    onRevoke: (id: number) => revoke.mutateAsync({ id }),
    onRefresh: () => void client.invalidateQueries({ queryKey: getGetInviteCodesQueryKey() }),
    onUnauthorized: () => router.replace('/login'),
  };
}
