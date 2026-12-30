// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 이미 로그인한 운영자는 로그인 화면 대신 홈으로
// 📍 이 파일: apps/admin/src/features/auth/hooks/useRedirectIfLoggedIn.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — AdminLoginPage.tsx, @gilnyang/api/admin(useGetAuthMe), constants.ts
// 📚 근거 — web 로그인 화면(features/auth)과 같은 방식
// ══════════════════════════════════════════════════════════════
//
// `GET /auth/me`가 성공하면 이미 로그인한 운영자라서 홈으로 보내요. 로그아웃 상태면 401이 오는 게 정상이고,
// 그 401은 인터셉터가 `/login`에서는 무시해요(providers/AdminApiErrorHandlerBridge.tsx).
// 확인하는 동안 화면이 깜빡이지 않게 숨기되, 서버가 느려도 2초 뒤에는 로그인 화면을 보여 줘요.
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useGetAuthMe } from '@gilnyang/api/admin';

import { ADMIN_HOME_PATH, LOGIN_CHECK_TIMEOUT_MS } from '../constants';

export function useRedirectIfLoggedIn(): { isChecking: boolean } {
  const router = useRouter();
  const { data: me, isPending } = useGetAuthMe();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (me) router.replace(ADMIN_HOME_PATH);
  }, [me, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), LOGIN_CHECK_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return { isChecking: Boolean(me) || (isPending && !timedOut) };
}
