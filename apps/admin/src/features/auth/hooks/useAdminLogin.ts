// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 로그인 폼 상태·제출
// 📍 이 파일: apps/admin/src/features/auth/hooks/useAdminLogin.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — AdminLoginPage.tsx, constants.ts, @gilnyang/api/admin(usePostAuthLogin)
// 📚 근거 — 01 §7.1(실패 문구 `이메일 또는 비밀번호가 맞지 않아요.`), 07 §4.3(필수가 비면 버튼 비활성, 이유 문구 없음)
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 훅이 하는 일
//   - 이메일·비밀번호 입력값을 들고 있어요(필드가 2개라 react-hook-form 없이 useState로 충분해요).
//   - 이메일 형식이 틀리거나 비밀번호가 비면 버튼을 눌러 볼 수 없어요(`schema.ts`, 정책 07: 이유 문구는 따로 없어요).
//   - 제출하면 `POST /api/admin/v1/auth/login`을 보내요.
//       성공 → 캐시를 비우고 어드민 홈으로 이동해요. 이동하는 동안 버튼이 다시 눌리지 않게 로딩을 유지해요.
//       401(이메일·비밀번호 틀림)·429(요청 제한) → 서버가 준 문구를 비밀번호 칸 아래에 보여 줘요.
//       그 밖의 오류(네트워크·500) → 기본 안내 문구를 보여 줘요.
//   - 입력을 고치면 오류 문구를 지워요.
'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { usePostAuthLogin } from '@gilnyang/api/admin';

import { ADMIN_HOME_PATH, LOGIN_FALLBACK_ERROR_MESSAGE } from '../constants';
import { adminLoginSchema } from '../schema';

/** 서버가 준 문구가 있는 오류(401·429)만 그대로 보여 주고, 나머지는 기본 문구예요. */
function readLoginErrorMessage(error: unknown): string {
  if (isAxiosError<{ message?: unknown }>(error)) {
    const status = error.response?.status;
    const message = error.response?.data?.message;
    if ((status === 401 || status === 429) && typeof message === 'string') return message;
  }
  return LOGIN_FALLBACK_ERROR_MESSAGE;
}

export function useAdminLogin() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // 로그인에 성공했지만 화면이 아직 바뀌기 전이에요. 이 사이에 버튼이 다시 눌리지 않게 해요.
  const [isLeaving, setIsLeaving] = useState(false);

  const { mutate, isPending } = usePostAuthLogin({
    mutation: {
      onSuccess: () => {
        setIsLeaving(true);
        // 로그인 화면에서 확인용으로 받아 둔 `me`의 401 결과가 남지 않게 비워요.
        queryClient.clear();
        router.replace(ADMIN_HOME_PATH);
      },
      onError: (error) => setErrorMessage(readLoginErrorMessage(error)),
    },
  });

  const isSubmitting = isPending || isLeaving;
  // 이메일 형식이 틀리거나 비밀번호가 비면 버튼을 켜지 않아요(문구는 따로 없어요).
  const canSubmit = adminLoginSchema.safeParse({ email, password }).success && !isSubmitting;

  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setErrorMessage(null);
  };

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
    setErrorMessage(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); // 브라우저가 페이지를 새로고침하지 않게 해요.
    if (!canSubmit) return;
    setErrorMessage(null);
    mutate({ data: { email: email.trim(), password } });
  };

  return {
    email,
    password,
    errorMessage,
    canSubmit,
    isSubmitting,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  };
}
