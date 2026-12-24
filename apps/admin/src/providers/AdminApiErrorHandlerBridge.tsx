// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 전역 API 오류 처리 연결 (화면에는 아무것도 그리지 않아요)
// 📍 이 파일: apps/admin/src/providers/AdminApiErrorHandlerBridge.tsx
// 🔨 상태: 구현(2026-12-23) — 어드민 로그인 `A1`
// 🔗 협력 및 연결 — packages/api의 refresh-interceptor.ts(어드민 API가 401이면 아래 동작을 불러요), AppProviders.tsx(QueryProvider 안에서 렌더링)
// 📚 근거 — 01 §7.1(어드민 access 8시간, refresh 없음 → 만료되면 다시 로그인), 07 §4.1·§4.9
// ══════════════════════════════════════════════════════════════
//
// 이 컴포넌트가 하는 일
//   `packages/api`의 인터셉터는 Next를 몰라서 "운영자 로그인이 풀렸다"고 알려 주기만 해요(onAdminUnauthenticated).
//   여기서 그 알림을 받아 안내 스낵바를 띄우고 캐시를 비운 뒤 로그인 화면(`/login`)으로 이동해요.
//   어드민은 refresh가 없어서 사용자 앱(web)과 달리 갱신을 시도하지 않고 바로 이동해요.
//
//   이미 `/login`에 있으면 가만히 있어요
//   로그인 화면도 "이미 로그인했나?" 확인하려고 `GET /auth/me`를 불러서, 로그아웃 상태면 401이 오는 게 정상이에요.
//   여기서 이동하거나 캐시를 비우면 로그인 화면이 반복해서 다시 요청해요. (로그인 요청 자체의 401은 인터셉터가 알리지 않아요.)
//
//   스낵바는 `AppProviders`의 SnackbarHost가 루트에 있어 화면을 이동해도 사라지지 않으므로,
//   이동 직전에 한 번만 띄우면 로그인 화면에서 보여요. 요청이 여러 개 동시에 401을 받아도 안내는 한 번만 해요.
'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { setApiErrorHandlers } from '@gilnyang/api';
import { enqueueSnackbar } from '@gilnyang/ui';

import { ADMIN_LOGIN_PATH, LOGIN_REQUIRED_MESSAGE } from '@/features/auth/constants';

export function AdminApiErrorHandlerBridge() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();

  // 동작이 불릴 때 "지금" 어느 화면인지 알아야 해서 ref에 최신 경로를 담아 둬요(등록은 한 번만 하고 다시 하지 않아요).
  const pathnameRef = useRef(pathname);
  // 이동하는 동안 같은 안내가 두 번 뜨지 않게 하는 표시예요(화면이 바뀌면 다시 내려요).
  const isLeavingRef = useRef(false);
  useEffect(() => {
    pathnameRef.current = pathname;
    isLeavingRef.current = false;
  }, [pathname]);

  useEffect(
    () =>
      setApiErrorHandlers({
        onAdminUnauthenticated: () => {
          if (pathnameRef.current === ADMIN_LOGIN_PATH || isLeavingRef.current) return;
          isLeavingRef.current = true;
          enqueueSnackbar(LOGIN_REQUIRED_MESSAGE);
          queryClient.clear();
          router.replace(ADMIN_LOGIN_PATH);
        },
      }),
    [router, queryClient],
  );

  return null;
}
