// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공통 Provider 조합
// 📍 이 파일: apps/admin/src/providers/AppProviders.tsx
// 🔨 상태: QueryProvider만 연결(2026-12-16, D 담당 요청 — 공통 설정 누락분). 다른 Provider는 필요할 때 여기에 감싸요.
//         2026-12-23 A 담당: 어드민 401(로그인 풀림) 처리 `AdminApiErrorHandlerBridge`를 QueryProvider 안에 추가(어드민 로그인 `A1`).
// 🔗 협력 및 연결 — QueryProvider.tsx, app/layout.tsx.
// 📚 근거 — 07 기술.
// ══════════════════════════════════════════════════════════════
'use client';

import type { ReactNode } from 'react';

import { SnackbarHost } from '@gilnyang/ui';

import { AdminApiErrorHandlerBridge } from './AdminApiErrorHandlerBridge';
import { QueryProvider } from './QueryProvider';
import * as styles from './SnackbarHost.css';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AdminApiErrorHandlerBridge />
      {children}
      <SnackbarHost className={styles.dock} />
    </QueryProvider>
  );
}
