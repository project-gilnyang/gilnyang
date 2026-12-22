// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 이미 로그인한 사용자는 로그인 화면 대신 홈으로
// 📍 이 파일: apps/web/src/features/auth/hooks/useRedirectIfLoggedIn.ts
// 🔨 상태: 구현(2026-12-22) — 정책 01 §6.2 표에 반영(사용자 결정)
// 🔗 협력 및 연결 — components/AuthPage.tsx가 부르고, 자동 생성 훅 useGetMe(`GET /me`)를 써요.
// ══════════════════════════════════════════════════════════════
//
// 이 훅이 하는 일
//   로그인 화면이 열릴 때 `GET /me`로 내 정보를 물어봐서, 이미 로그인한 상태면 홈(`/`)으로 보내요.
//   - 로그인하지 않았으면 `/me`가 401이라 화면에 그대로 있어요(콘솔에 401 한 줄이 보이는 건 정상이에요).
//   - 정지 계정(403)이나 점검(503)이어도 화면에 그대로 있어요(별도 처리는 인터셉터가 맡을 일이에요).
//   - 서버 응답은 TanStack Query가 갖고 있어서 zustand나 useState에 복사하지 않아요(정책 07 §4.2).
//
// 반환값 `isChecking`
//   "아직 로그인 여부를 모르거나(응답 대기), 로그인한 걸 알고 홈으로 이동하는 중"이면 true예요.
//   화면은 이 동안 숨겨 두어서, 로그인한 사용자에게 로그인 화면이 잠깐 번쩍이는 걸 막아요.
//   서버가 느리거나 죽어서 응답이 오래 안 와도 로그인을 못 하면 안 되니까, 2초가 지나면 숨김을 풀어요.
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useGetMe } from '@gilnyang/api/user';

import { HOME_PATH } from '../constants';

/** 로그인 여부 확인 때문에 화면을 숨기는 최대 시간이에요. */
const CHECK_TIMEOUT_MS = 2000;

export function useRedirectIfLoggedIn(): { isChecking: boolean } {
  const router = useRouter();
  const { data: me, isPending } = useGetMe();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (me) router.replace(HOME_PATH);
  }, [me, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), CHECK_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return { isChecking: Boolean(me) || (isPending && !timedOut) };
}
