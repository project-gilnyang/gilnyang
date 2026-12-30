// 담당 E · A2 승급 심사 승인·반려 및 캐시 갱신.
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetGuardianApplicationsIdQueryKey,
  getGetGuardianApplicationsQueryKey,
  usePostGuardianApplicationsIdApprove,
  usePostGuardianApplicationsIdReject,
} from '@gilnyang/api/admin';
import { reviewFailure, type ReviewAction, type ReviewFailure } from '../utils/application-error';

export function useGuardianApplicationMutations(id: number) {
  const client = useQueryClient();
  const approve = usePostGuardianApplicationsIdApprove();
  const reject = usePostGuardianApplicationsIdReject();

  async function review(action: ReviewAction): Promise<ReviewFailure | null> {
    let failure: ReviewFailure | null = null;
    try {
      const mutation = action === 'approve' ? approve : reject;
      await mutation.mutateAsync({ id });
    } catch (error) {
      failure = reviewFailure(error, action);
      if (failure.kind === 'unauthorized' || failure.kind === 'error') return failure;
    }
    // 성공·경합·삭제 시 뒤로 가기로 이전 심사 버튼이나 서명 URL을 다시 쓰지 않는다.
    const detail = { queryKey: getGetGuardianApplicationsIdQueryKey(id), exact: true };
    await client.cancelQueries(detail);
    client.removeQueries(detail);
    void client.invalidateQueries({ queryKey: getGetGuardianApplicationsQueryKey() });
    return failure;
  }
  return review;
}
