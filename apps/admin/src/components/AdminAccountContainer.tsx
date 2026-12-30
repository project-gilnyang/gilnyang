'use client';

// 담당 E · 정책 01 §7.1. 화면 부품(`AdminAccount`)은 E, API 연결은 A가 해요.
// 2026-12-23 A 담당(어드민 로그인 `A1`): `GET /auth/me`(이메일)와 `POST /auth/logout`을 연결하고 개발용 가짜 이메일은 지웠다.
//   - 이메일: 불러오는 중 → `loading`, 성공 → `ready`(이메일), 실패 → `error`(다시 시도). 401은 `AdminApiErrorHandlerBridge`가 로그인 화면으로 보내요.
//   - 로그아웃: 성공하면 캐시를 비우고 `/login`으로 이동해요. 실패하면 스낵바로 알려요(401이면 브리지가 이동시켜요).
import { redirect, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { useGetAuthMe, usePostAuthLogout } from '@gilnyang/api/admin';
import { AdminAccount, enqueueSnackbar, type AdminAccountState } from '@gilnyang/ui';

import { ADMIN_LOGIN_PATH } from '@/features/auth/constants';

interface AdminAccountContainerProps {
  /** 화면 미리보기 등에서 상태를 직접 정할 때만 써요. 없으면 실제 API로 정해요. */
  state?: AdminAccountState | { status: 'unauthenticated' };
}

/** 로그아웃 요청이 실패했을 때 보여 주는 문구예요(제안값). */
const LOGOUT_FAILED_MESSAGE = '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.';

export function AdminAccountContainer({ state }: AdminAccountContainerProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useGetAuthMe();
  const { mutate: logout, isPending: isLoggingOut } = usePostAuthLogout({
    mutation: {
      onSuccess: () => {
        queryClient.clear(); // 이 운영자의 데이터가 다음 로그인에 남지 않게 비워요.
        router.replace(ADMIN_LOGIN_PATH);
      },
      onError: () => enqueueSnackbar(LOGOUT_FAILED_MESSAGE),
    },
  });

  if (state?.status === 'unauthenticated') redirect(ADMIN_LOGIN_PATH);
  if (state) return <AdminAccount state={state} />;

  const accountState: AdminAccountState = me.data
    ? { status: 'ready', email: me.data.email }
    : me.isPending
      ? { status: 'loading' }
      : { status: 'error', onRetry: () => void me.refetch(), retrying: me.isRefetching };

  return <AdminAccount state={accountState} onLogout={() => logout()} loggingOut={isLoggingOut} />;
}
