// 담당 E · MY14·MY15 수호집사 초대 코드
import { useQueryClient } from '@tanstack/react-query';
import { getGetMeInviteCodesQueryKey, usePostMeInviteCodes } from '@gilnyang/api/user';
import { appendIssued } from '../utils/invite-code-state';
import { inviteError } from '../utils/invite-code-error';

export function useIssueInviteCode() {
  const client = useQueryClient();
  const queryKey = getGetMeInviteCodesQueryKey();
  // 재시도 금지와 networkMode는 웹 QueryProvider의 설정을 따른다.
  return usePostMeInviteCodes({
    mutation: {
      onSuccess: async (result) => {
        await client.cancelQueries({ queryKey, exact: true });
        client.setQueryData(queryKey, (previous) => appendIssued(previous, result));
        void client.invalidateQueries({ queryKey, exact: true });
      },
      onError: (error) => {
        if (inviteError(error).kind === 'limit')
          void client.invalidateQueries({ queryKey, exact: true });
      },
    },
  });
}
