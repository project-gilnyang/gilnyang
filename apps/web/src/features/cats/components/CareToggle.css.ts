// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CareToggle 스타일
// 📍 이 파일: apps/web/src/features/cats/components/CareToggle.css.ts
// 📚 근거 — 02 §6.12, Figma ⑤-A `48:39` / `122:250`.
// ══════════════════════════════════════════════════════════════
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const button = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: vars.dimension.x2,
    height: 52,
    padding: `0 ${vars.dimension.x5}`,
    borderRadius: vars.radius.r3,
    fontSize: 16,
    fontWeight: 700,
    lineHeight: '22px',
    cursor: 'pointer',
    transition: 'background-color 140ms ease, border-color 140ms ease, color 140ms ease',
    selectors: {
      '&:disabled': {
        opacity: 0.65,
        cursor: 'not-allowed',
      },
    },
  },
  variants: {
    cared: {
      false: {
        background: vars.color.bg.layerDefault,
        border: `1.5px solid ${vars.color.stroke.neutralWeak}`,
        color: vars.color.fg.brand,
      },
      true: {
        background: vars.color.bg.brandSolid,
        border: `1.5px solid ${vars.color.bg.brandSolid}`,
        color: vars.color.fg.onBrandSolid,
      },
    },
    fullWidth: {
      true: {
        width: '100%',
      },
      false: {},
    },
  },
  defaultVariants: {
    cared: false,
    fullWidth: true,
  },
});

export const icon = recipe({
  base: {
    width: 20,
    height: 20,
    flexShrink: 0,
  },
  variants: {
    cared: {
      false: { color: vars.color.fg.brand },
      true: { color: vars.color.fg.onBrandSolid },
    },
  },
  defaultVariants: {
    cared: false,
  },
});
