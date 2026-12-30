// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공통 Provider 조합
// 📍 이 파일: apps/web/src/providers/AppProviders.tsx
// 🔨 상태: QueryProvider만 연결(2026-12-16, D 담당 요청 — 공통 설정 누락분). 다른 Provider는 필요할 때 여기에 감싸요.
// 🔗 협력 및 연결 — QueryProvider.tsx, app/layout.tsx.
// 📚 근거 — 07 기술.
// ══════════════════════════════════════════════════════════════
'use client';

import type { ReactNode } from 'react';

import { ApiErrorHandlerBridge } from './ApiErrorHandlerBridge';
import { WebSnackbarHost } from './WebSnackbarHost';
import { QueryProvider } from './QueryProvider';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <ApiErrorHandlerBridge />
      {children}
      <WebSnackbarHost />
    </QueryProvider>
  );
}
