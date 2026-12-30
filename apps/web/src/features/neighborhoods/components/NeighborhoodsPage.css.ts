// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 활동 동네 화면 스타일 (목록 · 바꾸기 · 추가)
// 📍 이 파일: apps/web/src/features/neighborhoods/components/NeighborhoodsPage.css.ts
// 🔨 상태: 구현(2026-12-28)
// 📚 근거 — Figma MY7 `351:532` · MY8-1 `356:650`
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
});

export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
});

export const backButton = style({
  position: 'absolute',
  left: 12,
  display: 'flex',
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const backIcon = style({ width: 28, height: 28 });

export const title = style({ margin: 0, fontSize: 18, fontWeight: 700 });

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  padding: `28px ${vars.spacingX.globalGutter}`,
});

export const description = style({
  margin: 0,
  fontSize: 14,
  lineHeight: '26px',
  color: vars.color.fg.neutralMuted,
});

export const cards = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  margin: '20px 0 24px',
  padding: 0,
  listStyle: 'none',
});

export const card = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.dimension.x3,
  minHeight: 88,
  padding: '14px 16px',
  borderRadius: 16,
  background: vars.color.bg.neutralWeak,
});

export const cardTexts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  minWidth: 0,
});

export const slotName = style({
  fontSize: 13,
  fontWeight: 500,
  color: vars.color.fg.neutralMuted,
});

export const regionName = style({ fontSize: 17, fontWeight: 700 });

export const emptyName = style({ fontSize: 16, color: vars.color.fg.neutralMuted });

const action = {
  flexShrink: 0,
  height: 36,
  minWidth: 72,
  padding: '0 14px',
  border: 'none',
  borderRadius: 10,
  fontSize: 14,
  cursor: 'pointer',
};

export const changeButton = style({
  ...action,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  fontWeight: 500,
});

export const lockedButton = style({
  ...action,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.placeholder,
  fontWeight: 700,
});

export const addButton = style({
  ...action,
  minWidth: 84,
  background: vars.color.bg.brandWeak,
  color: vars.color.fg.brandContrast,
  fontWeight: 700,
});

export const skeleton = style({ height: 88, borderRadius: 16 });
