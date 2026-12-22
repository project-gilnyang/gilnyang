// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 탭 카드 덱 · 스와이프 오버레이 스타일
// 📍 이 파일: apps/web/src/features/cats/components/CatTileOverlay.css.ts
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const deck = style({
  position: 'relative',
  width: 358,
  maxWidth: '100%',
  marginBottom: 16,
});

export const deckLayer = style({
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  transformOrigin: 'center center',
  willChange: 'transform, opacity',
});

export const deckPlaceholder = style({
  width: '100%',
  height: '100%',
  borderRadius: 22,
  border: '1px solid rgba(255, 255, 255, 0.22)',
  background: 'rgba(255, 255, 255, 0.14)',
});

export const swipeStage = style({
  position: 'relative',
  zIndex: 3,
  width: '100%',
  touchAction: 'pan-y',
  userSelect: 'none',
  willChange: 'transform, opacity',
});

export const swipeAnimated = style({
  transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      transition: 'none',
    },
  },
});

export const navRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x3,
  marginTop: vars.dimension.x1,
});

export const navButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  border: '1px solid rgba(255, 255, 255, 0.28)',
  borderRadius: vars.radius.full,
  background: 'rgba(26, 31, 41, 0.56)',
  color: vars.color.fg.onNeutralSolid,
  cursor: 'pointer',
  selectors: {
    '&:disabled': {
      opacity: 0.32,
      cursor: 'default',
    },
  },
});

export const counterPill = style({
  minWidth: 64,
  padding: '6px 12px',
  borderRadius: vars.radius.full,
  background: 'rgba(26, 31, 41, 0.56)',
  color: vars.color.fg.onNeutralSolid,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: '18px',
  textAlign: 'center',
  fontVariantNumeric: 'tabular-nums',
});
