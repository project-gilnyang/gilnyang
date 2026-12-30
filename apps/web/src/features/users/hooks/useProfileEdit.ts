// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 프로필 수정 Orval 훅 조합
// 📍 이 파일: apps/web/src/features/users/hooks/useProfileEdit.ts
// 🔨 상태: 구현(2026-12-29) — 프로필 수정(`MY5`~`MY6`).
// 🔗 협력 및 연결 — components/ProfileEditPage.tsx가 부르고, 자동 생성 훅 useGetMe(`GET /me`) ·
//    usePatchMeProfile(`PATCH /me/profile`)을 써요.
// 📚 근거 — 01 §6.4(저장 성공 → MY 홈 + 새 값이 모든 곳에 바로 반영, 중복·금칙어 → `MY6`, 네트워크 실패 → `MY5-3` 스낵바),
//           07 §4.2(서버 데이터는 TanStack Query가 가짐)
// ══════════════════════════════════════════════════════════════
//
// 이 훅이 하는 일
//   1) 내 정보(`GET /me`)를 불러와요. 화면은 불러온 뒤에야 폼을 그려요(사진 업로더가 처음 값만 읽기 때문).
//   2) `save(patch)`: 저장 요청을 보내고 결과를 돌려줘요.
//      - 성공: 응답(= `GET /me`와 같은 모양)을 내 정보 캐시에 바로 넣고, 나머지 캐시는 "오래됨"으로 표시해서
//        카드의 `Found by` 같은 닉네임이 다음에 열 때 새 값으로 다시 불러와져요. 그리고 이전 화면(MY 홈)으로 가요.
//      - 400 `NICKNAME_UNAVAILABLE`(중복·금칙어): 'nickname-unavailable'을 돌려줘요(폼이 입력창을 빨갛게).
//      - 그 밖의 실패(네트워크 오류 등): 스낵바를 띄우고 'failed'를 돌려줘요(입력은 그대로 남아요).
'use client';

import { isAxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import {
  getGetMeQueryKey,
  useGetMe,
  usePatchMeProfile,
  type PatchMeProfileRequestDto,
} from '@gilnyang/api/user';
import { ERROR_CODE } from '@gilnyang/shared';
import { enqueueSnackbar } from '@gilnyang/ui';

import { MY_HREF, PROFILE_EDIT } from '../constants';

export type ProfileSaveResult = 'saved' | 'nickname-unavailable' | 'failed';

/** 서버 오류 응답 `{ code, message }`의 code예요. 네트워크 오류처럼 응답이 없으면 undefined예요. */
function errorCodeOf(error: unknown): string | undefined {
  if (!isAxiosError<{ code?: unknown }>(error)) return undefined;
  const code = error.response?.data?.code;
  return typeof code === 'string' ? code : undefined;
}

export function useProfileEdit() {
  const router = useRouter();
  const queryClient = useQueryClient();

  //공통 설정 QueryProvider에 staleTime 옵션이 없음 따라서 여기서 직접 설정해야됨 (MY 홈과 같은 60초)
  const me = useGetMe({ query: { staleTime: 60_000 } });
  const mutation = usePatchMeProfile();

  /** 이전 화면(MY 홈)으로 돌아가요. 주소를 바로 열어 기록이 없으면 MY 홈으로 가요. */
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.replace(MY_HREF.me);
  };

  const save = async (patch: PatchMeProfileRequestDto): Promise<ProfileSaveResult> => {
    try {
      const updated = await mutation.mutateAsync({ data: patch });
      queryClient.setQueryData(getGetMeQueryKey(), updated);
      // 내 정보는 응답으로 바로 바꾸고, 나머지(카드 `Found by` 등)는 오래됨으로 표시해 다음에 새로 불러옴
      //위의 행에서 setQueryData로 me 쿼리를 이미 업데이트 함
      //predicate: invalidateQueries()로 쿼리를 stale 처리할 항목을 고를 수 있게 해줌
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== getGetMeQueryKey()[0],
      });
      goBack();
      return 'saved';
    } catch (error) {
      if (errorCodeOf(error) === ERROR_CODE.NICKNAME_UNAVAILABLE) return 'nickname-unavailable';
      enqueueSnackbar(PROFILE_EDIT.saveFailed);
      return 'failed';
    }
  };

  return { me, save, goBack };
}
