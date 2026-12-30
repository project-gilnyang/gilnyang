// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 전역 API 오류 처리 연결 (화면에는 아무것도 그리지 않아요)
// 📍 이 파일: apps/web/src/providers/ApiErrorHandlerBridge.tsx
// 🔨 상태: 구현(2026-12-23), 오프라인 안내 스낵바 추가(2026-12-28 팀 결정, A 동의로 D가 수정, 정책 미개정)
// 🔗 협력 및 연결 — packages/api의 refresh-interceptor.ts(오류를 감지해서 아래 동작을 불러요), AppProviders.tsx(QueryProvider 안에서 렌더링)
// 📚 근거 — 07 §4.1(503 → ㊽-1, 403 USER_SUSPENDED → ㊽-2, 401 갱신 실패 → 캐시 비우기 + 이동), 01 §6.8. 401 갱신 실패 후 이동은 `①`이 아니라 `/login`(사용자 결정 2026-12-23, 정책 미개정)
// ══════════════════════════════════════════════════════════════
//
// 이 컴포넌트가 하는 일
//   `packages/api`의 인터셉터는 Next를 몰라서 "점검이다", "정지다", "로그인이 풀렸다"를 알려 주기만 해요.
//   여기서 그 알림을 받아 실제로 화면을 이동하고 캐시를 비워요(라우터와 QueryClient를 쓸 수 있는 곳이라서요).
//
//   알림                      | 이 앱의 동작
//   --------------------------|-------------------------------------------------------------
//   onMaintenance (503)       | `/maintenance`로 이동(이미 거기 있으면 가만히 있어요)
//   onSuspended (403)         | `/suspended`로 이동(이미 거기 있으면 가만히 있어요)
//   onUnauthenticated (401)   | 로그인 없이 볼 수 있는 화면이면 가만히 있어요. 회원 전용 화면이면 안내 스낵바를 띄우고 캐시를 모두 비운 뒤 로그인 화면(`/login`)으로 이동해요.
//   브라우저 `offline` 이벤트  | 인터넷 연결이 끊긴 순간 안내 스낵바를 한 번 띄워요(다시 연결될 때는 띄우지 않아요, 화면이 자동으로 다시 불러와요).
//
//   "로그인 없이 볼 수 있는 화면"에서 이동하지 않는 이유
//   홈·로그인·고양이 상세 같은 화면은 로그인하지 않은 사람도 열어요. 이런 화면은 `GET /me`가 401인 게 정상이라,
//   여기서 홈으로 보내거나 캐시를 비우면 로그인 화면이 열리자마자 쫓겨나고(홈은 계속 다시 요청하고) 반복돼요.
//   스낵바는 `WebSnackbarHost`가 루트에 있어 화면을 이동해도 사라지지 않으므로, 이동 직전에 한 번만 띄우면 로그인 화면에서 보여요.
//   캐시를 비우면 화면이 `/me`를 다시 요청 → 401 → 또 비우는 반복도 생겨서, 비우는 것도 회원 전용 화면에서만 해요.
'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { setApiErrorHandlers } from '@gilnyang/api';
import { enqueueSnackbar } from '@gilnyang/ui';

const HOME_PATH = '/';
const LOGIN_PATH = '/login';
const MAINTENANCE_PATH = '/maintenance';
const SUSPENDED_PATH = '/suspended';

/** 로그인이 풀려 로그인 화면으로 보낼 때 띄우는 안내 문구예요(문구는 제안값, 바꿀 때는 여기만 고치세요). */
const LOGIN_REQUIRED_MESSAGE = '로그인이 필요해요. 로그인 화면으로 이동해요.';
/** 인터넷 연결이 끊겼을 때 띄우는 안내 문구예요(2026-12-28 팀 결정). */
const OFFLINE_MESSAGE = '인터넷 연결이 끊겼어요. 연결을 확인해 주세요.';

/**
 * 로그인하지 않아도 볼 수 있는 화면이에요(refresh가 실패해도 이동하지 않아요).
 * 새 공개 화면이 생기면 여기에 더하세요.
 */
const PUBLIC_PATHS: readonly string[] = [
  HOME_PATH,
  LOGIN_PATH,
  '/terms',
  '/privacy',
  MAINTENANCE_PATH,
  SUSPENDED_PATH,
  '/guardian/verify', // 수호집사 인증 위저드 Step 0은 비로그인 사용자가 봐요(D, 정책 04 §6.14)
];
/** 고양이 상세(`/cats/123`)는 비회원도 봐요. `/cats/new`는 숫자가 아니라 해당하지 않아요. */
const PUBLIC_CAT_DETAIL = /^\/cats\/\d+$/;

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname) || PUBLIC_CAT_DETAIL.test(pathname);
}

export function ApiErrorHandlerBridge() {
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
        onMaintenance: () => {
          if (pathnameRef.current !== MAINTENANCE_PATH) router.replace(MAINTENANCE_PATH);
        },
        onSuspended: () => {
          if (pathnameRef.current !== SUSPENDED_PATH) router.replace(SUSPENDED_PATH);
        },
        onUnauthenticated: () => {
          if (isPublicPath(pathnameRef.current) || isLeavingRef.current) return;
          isLeavingRef.current = true;
          enqueueSnackbar(LOGIN_REQUIRED_MESSAGE);
          queryClient.clear();
          router.replace(LOGIN_PATH);
        },
      }),
    [router, queryClient],
  );

  // 앱을 쓰는 도중 연결이 끊기면 알려요. 오프라인에서 처음 열거나 새로고침하면 앱이 실행되지 않아 여기까지 오지 않아요.
  useEffect(() => {
    const handleOffline = () => enqueueSnackbar(OFFLINE_MESSAGE);
    window.addEventListener('offline', handleOffline);
    return () => window.removeEventListener('offline', handleOffline);
  }, []);

  return null;
}
