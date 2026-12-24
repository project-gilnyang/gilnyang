// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 탭 목록 스타일 (`㉒` · `㉓` · `㉓-1`)
// 📍 이 파일: apps/web/src/features/cats/components/CatsPage.css.ts
// 📚 근거 — 02 §6.15, Figma 96:3 · 96:37 · 662:750.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

const ellipsis = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
} as const;

/** 빈 상태 · 불러오는 중 · 오류. 헤더(56px)와 탭바 자리(92px)를 뺀 높이에서 Figma처럼 가운데보다 조금 위에 둔다. */
export const centerState = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x4,
  minHeight: 'calc(100dvh - 148px - env(safe-area-inset-bottom, 0px))',
  padding: `0 ${vars.spacingX.globalGutter} 104px`,
});

export const emptyIcon = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 96,
  height: 96,
  borderRadius: vars.radius.full,
  background: vars.color.bg.neutralWeak,
  fontSize: 48,
  lineHeight: 1,
});

export const stateText = style({
  fontSize: 16,
  fontWeight: 500,
  lineHeight: '22px',
  textAlign: 'center',
  color: vars.color.fg.neutralMuted,
});

export const emptyLink = style({
  display: 'inline-flex',
  alignItems: 'center',
  height: 40,
  padding: `0 ${vars.dimension.x5}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.brandSolid,
  color: vars.color.fg.onBrandSolid,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '19px',
  textDecoration: 'none',
});

export const loginPrompt = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  textAlign: 'center',
});

export const loginIcon = style({
  marginBottom: vars.dimension.x3,
  fontSize: 44,
  lineHeight: 1,
});

export const loginTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '25px',
  color: vars.color.fg.neutral,
});

export const loginDesc = style({
  margin: `${vars.dimension.x1_5} 0 ${vars.dimension.x6}`,
  fontSize: 14,
  fontWeight: 400,
  lineHeight: '20px',
  color: vars.color.fg.neutralMuted,
});

export const loginButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  height: 52,
  borderRadius: vars.radius.r3_5,
  background: vars.color.bg.brandSolid,
  color: vars.color.fg.onBrandSolid,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  textDecoration: 'none',
});

export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  padding: `${vars.dimension.x4} ${vars.spacingX.globalGutter} 0`,
});

export const summary = style({
  padding: `${vars.dimension.x4_5} ${vars.dimension.x5}`,
  borderRadius: vars.radius.r4,
  background: vars.color.bg.brandWeak,
  color: vars.color.fg.neutral,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
});

export const summaryCount = style({
  color: vars.color.fg.brandContrast,
});

export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});

export const total = style({
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '19px',
  color: vars.color.fg.neutralMuted,
});

export const sortGroup = style({
  display: 'flex',
  gap: vars.dimension.x1_5,
});

export const sortChip = recipe({
  base: {
    height: 33,
    padding: `0 ${vars.dimension.x3}`,
    borderRadius: vars.radius.full,
    border: '1px solid',
    fontSize: 14,
    lineHeight: '19px',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  variants: {
    selected: {
      true: {
        background: vars.color.bg.brandWeak,
        borderColor: vars.color.bg.brandSolid,
        color: vars.color.fg.brandContrast,
        fontWeight: 700,
      },
      false: {
        background: vars.color.bg.layerDefault,
        borderColor: vars.color.stroke.neutralWeak,
        color: vars.color.fg.neutral,
        fontWeight: 500,
      },
    },
  },
});

export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  columnGap: vars.dimension.x3,
  rowGap: vars.dimension.x5,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const gridItem = style({
  minWidth: 0,
});

export const tile = style({
  display: 'flex',
  width: '100%',
  flexDirection: 'column',
  gap: vars.dimension.x1_5,
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
  textDecoration: 'none',
  cursor: 'pointer',
});

export const art = style({
  position: 'relative',
  width: '100%',
  aspectRatio: '1 / 1',
  overflow: 'hidden',
  borderRadius: vars.radius.r3_5,
});

export const skeletonRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.dimension.x2,
});

export const skeletonChips = style({
  display: 'flex',
  gap: vars.dimension.x1_5,
});

export const hiddenBadge = style({
  position: 'absolute',
  top: 10,
  left: 10,
  padding: `${vars.dimension.x1} ${vars.dimension.x2}`,
  borderRadius: vars.radius.full,
  background: vars.color.bg.neutralSolid,
  color: vars.color.fg.onNeutralSolid,
  fontSize: 12,
  fontWeight: 700,
  lineHeight: '14px',
});

export const name = style({
  ...ellipsis,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

export const region = style({
  ...ellipsis,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

export const date = style({
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.placeholder,
});

export const more = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.dimension.x3,
  minHeight: 40,
});

export const moreText = style({
  fontSize: 14,
  lineHeight: '19px',
  color: vars.color.fg.neutralMuted,
});
