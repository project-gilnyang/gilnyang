// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세: 정지·해제 요청
// 📍 이 파일: apps/admin/src/features/users/hooks/useUserSuspension.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — components/UserAccountCard.tsx, utils/user-error.ts
// 📚 근거 — 01 §7.2(`A3-2`·`A3-4`), 서버 `POST /users/:userId/suspend`·`unsuspend`(204, 본문 없음)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 정지·해제 요청을 보내고, 끝나면 상세와 목록을 다시 불러와요.
//   - 성공하면 스낵바로 알리고, 실패하면 스낵바에 원인을 보여 줘요(문구는 시안에 없어 제안값).
//   - 이미 탈퇴한 계정(409)·없는 사용자(404)여도 상세를 다시 불러와서 화면이 실제 상태를 따라가요.
//   - 이 함수는 오류를 던지지 않아요. 호출한 모달은 "끝났다"는 신호로 닫으면 돼요.
import { useQueryClient } from '@tanstack/react-query';

import {
  getGetUsersQueryKey,
  getGetUsersUserIdQueryKey,
  usePostUsersUserIdSuspend,
  usePostUsersUserIdUnsuspend,
} from '@gilnyang/api/admin';
import { enqueueSnackbar } from '@gilnyang/ui';

import { type UserAction, userActionErrorMessage } from '../utils/user-error';

// 오프라인일 때 재연결까지 요청이 멈추지 않고 바로 실패하게 해요(공지 폼과 같은 설정).
const mutationOptions = { mutation: { networkMode: 'always' } } as const;

const SUCCESS_MESSAGE: Record<UserAction, string> = {
  suspend: '계정을 정지했어요.',
  unsuspend: '정지를 해제했어요.',
};

export function useUserSuspension(userId: number) {
  const client = useQueryClient();
  const suspension = usePostUsersUserIdSuspend(mutationOptions); //정지 상태로 변경하는 훅(POST API와 연결)
  const release = usePostUsersUserIdUnsuspend(mutationOptions); //정지 해제 상태로 변경하는 훅

  async function refresh() {
    await Promise.all([
      //refresh 함수의 기능에 맞게 상태 변경 후 캐시를 새로고침한다
      //invalidateQueries: 넘겨준 쿼리키에 해당하는 데이터를 stale 처리하고 서버에서 새로 받아옴(refetch)
      //이후 화면이 자동으로 바뀜
      client.invalidateQueries({ queryKey: getGetUsersUserIdQueryKey(userId), exact: true }),
      client.invalidateQueries({ queryKey: getGetUsersQueryKey() }),
    ]);
  }

  async function run(action: UserAction) {
    try {
      //mutateAsync: suspesion이라는 API요청 함수를 보내고 끝날때까지 userId와 동일한지 확인하고 기다리는 메서드
      if (action === 'suspend') await suspension.mutateAsync({ userId });
      else await release.mutateAsync({ userId });
      enqueueSnackbar(SUCCESS_MESSAGE[action]);
    } catch (error) {
      enqueueSnackbar(userActionErrorMessage(error, action));
    }
    await refresh();
  }

  return {
    suspend: () => run('suspend'),
    unsuspend: () => run('unsuspend'),
    pending: suspension.isPending || release.isPending,
  };
}
