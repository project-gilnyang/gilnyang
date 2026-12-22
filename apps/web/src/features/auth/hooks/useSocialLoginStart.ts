// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 소셜 로그인 버튼을 눌러 이동 중인지 기억하는 훅
// 📍 이 파일: apps/web/src/features/auth/hooks/useSocialLoginStart.ts
// 🔨 상태: 구현(2026-12-22)
// 🔗 협력 및 연결 — components/AuthPage.tsx가 부르고, SocialLoginButton에 disabled·onStart로 넘겨요.
// ══════════════════════════════════════════════════════════════
//
// 이 훅이 하는 일
//   버튼을 누르면 `isRedirecting`을 true로 바꿔서 두 번 누르는 걸 막아요.
//   왜 막나요? 서버는 "로그인 시작"마다 임시 쿠키(state 짝)를 새로 심어요. 두 번 연달아 누르면 먼저 받은 쿠키가
//   나중 쿠키를 덮어써서 로그인이 `LOGIN_FAILED`로 끝날 수 있어요.
//
//   브라우저 뒤로가기로 이 화면에 돌아오면(bfcache) 화면이 "이동 중" 상태로 얼어붙을 수 있어요.
//   그래서 `pageshow` 이벤트(persisted)를 받으면 다시 false로 되돌려요.
'use client';

import { useEffect, useState } from 'react';

export function useSocialLoginStart() {
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setIsRedirecting(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  return { isRedirecting, startRedirect: () => setIsRedirecting(true) };
}
