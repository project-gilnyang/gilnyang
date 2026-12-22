// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 주 스트립 스타일 (Figma `㊲` 175:701)
// 📍 이 파일: apps/web/src/features/care-logs/components/WeekStrip.css.ts
// 🔨 상태: 구현(2026-12-22)
// ══════════════════════════════════════════════════════════════
import { recipe } from '@vanilla-extract/recipes';
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const strip = style({
  display: 'flex',
  justifyContent: 'space-between',
  // 세로 스크롤은 브라우저에 맡기고 가로 밀기만 우리가 받아요.
  touchAction: 'pan-y',
});

export const day = recipe({
  base: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: vars.dimension.x1,
    width: 48,
    padding: `${vars.dimension.x1_5} 0`,
    border: 'none',
    borderRadius: vars.radius.r6,
    background: 'none',
    fontFamily: 'inherit',
    cursor: 'pointer',
    selectors: {
      '&:disabled': { cursor: 'default' },
    },
  },
  variants: {
    selected: {
      true: { background: vars.color.bg.brandWeak },
      false: {},
    },
  },
});

export const weekday = recipe({
  base: { fontSize: 13, fontWeight: 500, color: vars.color.fg.neutralMuted },
  variants: {
    selected: {
      // 18px 미만 주황 글자는 brandContrast + Bold (00 §4.1)
      true: { fontWeight: 700, color: vars.color.fg.brandContrast },
      false: {},
    },
  },
});

export const circle = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: vars.radius.full,
    background: vars.color.bg.neutralWeak,
    fontSize: 15,
    fontWeight: 500,
    color: vars.color.fg.neutralMuted,
  },
  variants: {
    selected: {
      true: {
        background: vars.color.bg.brandSolid,
        fontWeight: 700,
        color: vars.color.fg.onBrandSolid,
      },
      false: {},
    },
  },
});

export const dot = recipe({
  base: {
    width: 4,
    height: 4,
    borderRadius: vars.radius.full,
    background: vars.color.fg.brand,
  },
  variants: {
    visible: {
      true: {},
      false: { visibility: 'hidden' },
    },
  },
});
