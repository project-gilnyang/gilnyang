'use client';

// 담당 E · 정책 01 §7.1. A의 GET /auth/me와 로그아웃 API가 준비되면 여기에서 연결한다.
import { redirect } from 'next/navigation';

import { AdminAccount, type AdminAccountState } from '@gilnyang/ui';

interface AdminAccountContainerProps {
  state?: AdminAccountState | { status: 'unauthenticated' };
}

// 화면 확인용 ID다. 로그인 요청을 보내거나 실제 운영자 세션으로 사용하지 않는다.
const previewAdminId = 1;

export function AdminAccountContainer({ state }: AdminAccountContainerProps) {
  if (state?.status === 'unauthenticated') redirect('/login');
  if (state) return <AdminAccount state={state} />;

  // API 연결 전에도 계정 영역은 유지하고, 운영 화면에는 테스트 ID를 노출하지 않는다.
  if (process.env.NODE_ENV !== 'development') return <AdminAccount state={{ status: 'loading' }} />;
  return (
    <AdminAccount state={{ status: 'ready', email: `개발용 운영자 (ID ${previewAdminId})` }} />
  );
}
