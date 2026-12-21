// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 · 돌봄 탭 공용 헤더 스타일
// 📍 이 파일: apps/web/src/components/CareTabHeader.css.ts
// 📚 근거 — Figma 999:828.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const header = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: 56,
  padding: `0 ${vars.spacingX.globalGutter}`,
  background: vars.color.bg.layerDefault,
});

export const tabs = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x6,
});

export const tab = recipe({
  base: {
    fontSize: 18,
    fontWeight: 700,
    lineHeight: '24px',
    textDecoration: 'none',
  },
  variants: {
    active: {
      true: { color: vars.color.fg.neutral },
      false: { color: vars.color.fg.neutralMuted },
    },
  },
});

export const addLink = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  borderRadius: vars.radius.full,
  color: vars.color.fg.neutral,
});
