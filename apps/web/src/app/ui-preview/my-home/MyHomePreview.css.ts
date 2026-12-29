// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 개발 전용 MY 홈 미리보기 스타일
// 📍 이 파일: apps/web/src/app/ui-preview/my-home/MyHomePreview.css.ts
// 🔨 상태: 미리보기 화면 위쪽 조작 막대만 꾸며요(화면 자체는 실제 MY 홈과 같은 부품).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const controls = style({
  display: 'grid',
  gap: vars.dimension.x2,
  maxWidth: 440,
  margin: '0 auto',
  padding: vars.dimension.x4,
  borderBottom: `1px solid ${vars.color.stroke.neutralMuted}`,
  background: vars.color.bg.neutralMuted,
});

export const note = style({
  margin: 0,
  fontSize: 12,
  color: vars.color.fg.neutralMuted,
});

export const group = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.dimension.x2,
});

export const chip = recipe({
  base: {
    padding: '6px 12px',
    border: `1px solid ${vars.color.stroke.neutralWeak}`,
    borderRadius: vars.radius.full,
    background: vars.color.bg.layerDefault,
    font: 'inherit',
    fontSize: 13,
    color: vars.color.fg.neutral,
    cursor: 'pointer',
  },
  variants: {
    active: {
      true: {
        borderColor: vars.color.stroke.brandSolid,
        background: vars.color.bg.brandWeak,
        color: vars.color.fg.brandContrast,
      },
      false: {},
    },
  },
});

export const check = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  fontSize: 13,
  color: vars.color.fg.neutral,
});
