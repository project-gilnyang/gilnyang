// ══════════════════════════════════════════════════════════════
// 👤 담당: E — web TabBar 배치 스타일
// 📍 이 파일: apps/web/src/components/TabBarNavigation.css.ts
// 🔗 협력 및 연결 — TabBarNavigation.tsx, packages/theme.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const dock = style({
  position: 'fixed',
  zIndex: 10,
  right: 0,
  bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  display: 'flex',
  justifyContent: 'center',
  paddingInline: vars.spacingX.globalGutter,
  pointerEvents: 'none',
});

export const bar = style({
  width: '100%',
  maxWidth: '398px',
  pointerEvents: 'auto',
});

export const listContentSpacer = style({
  // 16px content gap + 64px TabBar + 12px bottom gap, plus the safe area lifted by the dock.
  // This shared spacer owns the reservation; list pages should not add the same 92px again.
  flex: '0 0 auto',
  height: 'calc(92px + env(safe-area-inset-bottom, 0px))',
});
