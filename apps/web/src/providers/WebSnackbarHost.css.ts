// ══════════════════════════════════════════════════════════════
// 👤 담당: E — web Snackbar 고정 배치
// 📍 이 파일: apps/web/src/providers/WebSnackbarHost.css.ts
// 🔗 협력 및 연결 — WebSnackbarHost.tsx, packages/ui SnackbarHost.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

const hostBase = {
  position: 'fixed' as const,
  zIndex: 1100,
  left: '50%',
  width: 'calc(100vw - 32px)',
  maxWidth: '408px',
  transform: 'translateX(-50%)',
  pointerEvents: 'none' as const,
};

export const withTabBar = style({
  ...hostBase,
  bottom: 'calc(92px + env(safe-area-inset-bottom, 0px))',
});

export const withoutTabBar = style({
  ...hostBase,
  bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
});
