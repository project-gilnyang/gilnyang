// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 어드민 Snackbar 고정 배치
// 📍 이 파일: apps/admin/src/providers/SnackbarHost.css.ts
// 🔗 협력 및 연결 — AppProviders.tsx, packages/ui SnackbarHost.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

export const dock = style({
  position: 'fixed',
  zIndex: 1100,
  bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
  left: '50%',
  width: 'calc(100vw - 32px)',
  maxWidth: '398px',
  transform: 'translateX(-50%)',
  pointerEvents: 'none',
});
