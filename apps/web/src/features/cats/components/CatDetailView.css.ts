// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 상세 화면 스타일 (⑤-A · ⑤-B · ⑤-1 ~ ⑤-4)
// 📍 이 파일: apps/web/src/features/cats/components/CatDetailView.css.ts
// 📚 근거 — 02 §6.11 ~ §6.13, Figma 48:39 · 69:2 · 280:343 · 280:377 · 662:686.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

export const hero = recipe({
  base: {
    position: 'relative',
    width: '100%',
    height: 340,
    overflow: 'hidden',
    flexShrink: 0,
  },
  variants: {
    attribute: {
      SUN: {
        background: `linear-gradient(155deg, ${vars.color.card.sun.from} 0%, ${vars.color.card.sun.to} 100%)`,
      },
      FOREST: {
        background: `linear-gradient(155deg, ${vars.color.card.forest.from} 0%, ${vars.color.card.forest.to} 100%)`,
      },
      WATER: {
        background: `linear-gradient(155deg, ${vars.color.card.water.from} 0%, ${vars.color.card.water.to} 100%)`,
      },
      MOON: {
        background: `linear-gradient(155deg, ${vars.color.card.moon.from} 0%, ${vars.color.card.moon.to} 100%)`,
      },
    },
  },
  defaultVariants: {
    attribute: 'SUN',
  },
});

export const heroBg = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

export const heroCutout = style({
  position: 'absolute',
  left: '50%',
  bottom: 0,
  transform: 'translateX(-50%)',
  width: '88%',
  height: '92%',
  objectFit: 'contain',
  objectPosition: 'center bottom',
  pointerEvents: 'none',
});

export const topBar = style({
  position: 'absolute',
  top: vars.dimension.x4,
  left: vars.dimension.x4,
  right: vars.dimension.x4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  zIndex: 2,
});

export const circleButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  borderRadius: '9999px',
  border: 'none',
  background: 'rgba(255, 255, 255, 0.9)',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
});

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x5,
  padding: `${vars.dimension.x5} ${vars.dimension.x4} ${vars.dimension.x5}`,
});

export const hiddenBanner = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  padding: `${vars.dimension.x3} ${vars.dimension.x4}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralWeak,
  fontSize: 13,
  fontWeight: 500,
  color: vars.color.fg.neutralMuted,
});

export const badges = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.dimension.x2,
});

export const badge = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 10px',
    borderRadius: '9999px',
    fontSize: 12,
    fontWeight: 700,
    lineHeight: '16px',
  },
  variants: {
    tone: {
      rare: {
        background: 'linear-gradient(120deg, #e0f2fe 0%, #f3e8ff 50%, #fce7f3 100%)',
        color: '#4338ca',
      },
      attribute: {
        background: '#fef3c7',
        color: '#92400e',
      },
      verified: {
        background: '#dcfce7',
        color: '#166534',
      },
      popular: {
        background: vars.color.bg.brandWeak,
        color: vars.color.fg.brand,
      },
    },
  },
});

export const titleBlock = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1,
});

export const catName = style({
  margin: 0,
  fontSize: 24,
  fontWeight: 700,
  lineHeight: '32px',
  color: vars.color.fg.neutral,
});

export const catMeta = style({
  margin: 0,
  fontSize: 14,
  fontWeight: 400,
  lineHeight: '20px',
  color: vars.color.fg.neutralMuted,
});

export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
});

export const sectionLabel = style({
  margin: 0,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '20px',
  color: vars.color.fg.neutral,
});

export const coatCard = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.dimension.x3,
  padding: `${vars.dimension.x3} ${vars.dimension.x4}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralWeak,
});

export const coatText = style({
  fontSize: 14,
  lineHeight: '20px',
  color: vars.color.fg.neutral,
});

export const coatDesc = style({
  color: vars.color.fg.neutralMuted,
  marginLeft: vars.dimension.x2,
});

export const valueText = style({
  margin: 0,
  fontSize: 15,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
  whiteSpace: 'pre-line',
});

export const mapBox = style({
  width: '100%',
  height: 160,
  borderRadius: vars.radius.r3,
  overflow: 'hidden',
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
});

export const locationRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  fontSize: 14,
  lineHeight: '20px',
  color: vars.color.fg.neutralMuted,
});

export const footerDock = style({
  width: '100%',
  padding: `0 ${vars.dimension.x4} calc(${vars.dimension.x8} + env(safe-area-inset-bottom))`,
});

export const sheetActions = style({
  display: 'flex',
  flexDirection: 'column',
});

export const sheetActionButton = recipe({
  base: {
    width: '100%',
    padding: `${vars.dimension.x4} ${vars.dimension.x2}`,
    border: 'none',
    background: 'transparent',
    textAlign: 'left',
    fontSize: 16,
    fontWeight: 500,
    cursor: 'pointer',
  },
  variants: {
    tone: {
      default: { color: vars.color.fg.neutral },
      danger: { color: vars.color.fg.critical },
    },
  },
  defaultVariants: {
    tone: 'default',
  },
});

export const fallbackState = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '60dvh',
  padding: vars.dimension.x6,
  fontSize: 15,
  color: vars.color.fg.neutralMuted,
  textAlign: 'center',
});
