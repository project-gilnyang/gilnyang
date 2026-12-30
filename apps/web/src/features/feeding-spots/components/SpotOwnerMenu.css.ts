// ══════════════════════════════════════════════════════════════
// 👤 담당: C — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotOwnerMenu.css.ts
// 🔨 상태: 구현(2026-12-28)
// 📚 근거 — Figma ⑥-1 (165:242)
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const menuButton = style({
  position: 'absolute',
  zIndex: 2,
  top: 14,
  right: vars.spacingX.globalGutter,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.bg.layerFloating,
  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const menuIcon = style({ width: 20, height: 20 });

export const item = style({
  display: 'flex',
  alignItems: 'center',
  width: '100%',
  height: 56,
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  fontSize: 17,
  fontWeight: 500,
  cursor: 'pointer',
});

export const deleteItem = style([item, { color: vars.color.fg.critical }]);
