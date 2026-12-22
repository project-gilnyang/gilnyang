// ══════════════════════════════════════════════════════════════
// 👤 담당: E — web 앱 전역 Snackbar 배치
// 📍 이 파일: apps/web/src/providers/WebSnackbarHost.tsx
// 🔗 협력 및 연결 — AppProviders.tsx, /ui-preview.
// 📚 근거 — 정책 00 §4.2, 정책 05 §3.2.
// ══════════════════════════════════════════════════════════════
'use client';

import { usePathname } from 'next/navigation';

import { SnackbarHost } from '@gilnyang/ui';

import * as styles from './WebSnackbarHost.css';

const TAB_PATHS = new Set(['/', '/cats', '/care-logs', '/me']);

function normalizePathname(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, '');
  return normalized || '/';
}

export function WebSnackbarHost() {
  const pathname = normalizePathname(usePathname());

  // /ui-preview는 실제 viewport 배치까지 검증하므로 전역 Host 대신 페이지 Host만 사용한다.
  if (pathname === '/ui-preview' || pathname.startsWith('/ui-preview/')) return null;

  const hostClassName =
    pathname === '/login'
      ? styles.loginScreen
      : TAB_PATHS.has(pathname)
        ? styles.withTabBar
        : styles.withoutTabBar;

  return <SnackbarHost className={hostClassName} />;
}
