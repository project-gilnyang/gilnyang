// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 로그인 실패 안내 훅
// 📍 이 파일: apps/web/src/features/auth/hooks/useLoginErrorNotice.ts
// 🔨 상태: 구현(2026-12-22)
// 🔗 협력 및 연결 — components/AuthPage.tsx가 부르고, constants.ts의 문구와 @gilnyang/ui의 enqueueSnackbar를 써요.
// 📚 근거 — 01 §6.2(소셜 로그인 중 오류 → `⓪` + 스낵바 ⓪-1, 재가입 차단 ⓪-2)
// ══════════════════════════════════════════════════════════════
//
// 이 훅이 하는 일
//   서버가 실패 때 `/login?error=LOGIN_FAILED`(또는 REJOIN_BLOCKED)로 보내면, 화면이 열릴 때
//     ① 오류 종류에 맞는 스낵바 문구를 한 번 띄우고
//     ② 주소를 `/login`으로 정리해요(새로고침해도 스낵바가 또 뜨지 않게).
//   모르는 `?error=` 값은 스낵바를 띄우지 않고 주소만 정리해요.
//
// 상태(state)는 만들지 않아요. 오류 종류는 주소(`?error=`)에서 매번 읽는 값이에요.
'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { enqueueSnackbar } from '@gilnyang/ui';

import { LOGIN_ERROR_MESSAGES, LOGIN_PATH, isLoginErrorCode } from '../constants';

export function useLoginErrorNotice(): void {
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  // 개발 모드(React StrictMode)는 효과를 두 번 실행해서 스낵바가 두 번 뜰 수 있어요. 처리한 값을 기억해 한 번만 띄워요.
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (error === null) {
      handledRef.current = null;
      return;
    }
    if (handledRef.current === error) return;
    handledRef.current = error;

    if (isLoginErrorCode(error)) {
      enqueueSnackbar(LOGIN_ERROR_MESSAGES[error]);
    }
    router.replace(LOGIN_PATH);
  }, [error, router]);
}
