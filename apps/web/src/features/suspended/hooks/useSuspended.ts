// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/suspended/hooks/useSuspended.ts
// 🔨 상태: 구현(2026-12-23) — `㊽-2` 정지된 계정
// 🔗 협력 및 연결 — components/SuspendedPage.tsx가 부르고, 자동 생성 훅 useGetMe(`GET /me`)·usePostAuthLogout(`POST /auth/logout`)을 써요.
// 📚 근거 — 01 §6.8(`로그아웃` 버튼만, 로그아웃하면 쿠키 삭제 후 `①`), 01 §6.2(정지 계정 `403 USER_SUSPENDED`, 쿠키는 지우지 않음),
//           07 §4.2(서버 데이터는 TanStack Query가 가짐 — zustand · useState에 복사하지 않음)
// ══════════════════════════════════════════════════════════════
//
// 이 훅이 하는 일
//   1) 이 화면을 보여 줘도 되는지 확인해요. 정지 전용 조회 API가 없어서 `GET /me`의 결과로 판단해요(정책에 없는 제 판단, 정책 미개정).
//      `/me`는 정지 계정을 `403 USER_SUSPENDED`로 거절해요(가드 S).
//        - 403(정지)      → 화면을 보여 줘요.
//        - 200(정상)      → 정지가 아니니 홈(`/`)으로 보내요. (주소를 직접 열었거나, 정지가 풀린 뒤 다시 연 경우)
//        - 401(비로그인)  → 로그인 화면(`/login`)으로 보내요.
//        - 그 밖의 오류(네트워크 등) → 판단할 수 없어서 화면을 그대로 보여 줘요. 이 화면에서 할 수 있는 건 로그아웃뿐이라 해가 없어요.
//   2) `logout()`: `POST /auth/logout`으로 쿠키 2개를 지우고, 성공하면 캐시를 비운 뒤 홈으로 이동해요. 실패하면 스낵바만 띄워요.
//
// 반환값 `isChecking`
//   "아직 정지 여부를 모르거나, 정지가 아니라서 다른 화면으로 이동하는 중"이면 true예요.
//   화면은 이 동안 숨겨 두어서, 정지가 아닌 사용자에게 정지 화면이 잠깐 번쩍이는 걸 막아요(로그인·점검 화면과 같은 방식).
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { useGetMe, usePostAuthLogout } from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

import { getCurrentPushEndpoint } from '@/lib/web-push';

import { HOME_PATH, LOGIN_PATH, LOGOUT_FAILED_MESSAGE } from '../constants';

export interface UseSuspendedResult {
  /** 정지 여부를 확인하는 중이거나 다른 화면으로 이동하는 중이에요. 이 동안 화면을 숨겨요. */
  isChecking: boolean;
  /** 로그아웃을 요청하고 있어요(요청 중이거나 성공해서 홈으로 이동하는 중). 이 동안 버튼을 눌러도 다시 요청하지 않아요. */
  isLoggingOut: boolean;
  /** 로그아웃 버튼을 눌렀을 때 불러요. */
  logout: () => void;
}

export function useSuspended(): UseSuspendedResult {
  const router = useRouter();
  const queryClient = useQueryClient();

  // retry를 끈 이유: 기본값(3번 재시도)이면 서버가 응답하지 않을 때 화면이 몇 초 동안 숨겨진 채로 남아요.
  const { data: me, error, isPending } = useGetMe({ query: { retry: false } });
  const errorStatus = error?.response?.status;

  const isActiveUser = Boolean(me); // 200 — 정지가 아님
  const isLoggedOut = errorStatus === 401;

  useEffect(() => {
    if (isActiveUser) router.replace(HOME_PATH);
    else if (isLoggedOut) router.replace(LOGIN_PATH);
  }, [isActiveUser, isLoggedOut, router]);

  const {
    mutate,
    isPending: isLogoutPending,
    isSuccess: isLogoutSuccess,
  } = usePostAuthLogout({
    mutation: {
      onSuccess: () => {
        // 이전 사용자의 서버 데이터(내 정보 등)가 다음 로그인에 남지 않도록 캐시를 모두 비워요.
        queryClient.clear();
        router.replace(HOME_PATH);
      },
      onError: () => enqueueSnackbar(LOGOUT_FAILED_MESSAGE),
    },
  });

  return {
    isChecking: isPending || isActiveUser || isLoggedOut,
    isLoggingOut: isLogoutPending || isLogoutSuccess,
    logout: () => {
      if (isLogoutPending || isLogoutSuccess) return;
      // 이 브라우저의 웹 푸시 구독 endpoint를 함께 보내면 서버가 그 구독만 지워요(없으면 구독 삭제 없이 로그아웃).
      void getCurrentPushEndpoint().then((endpoint) =>
        mutate(endpoint ? { data: { endpoint } } : {}),
      );
    },
  };
}
