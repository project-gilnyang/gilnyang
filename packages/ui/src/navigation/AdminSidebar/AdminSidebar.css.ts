// 담당 E · Figma 1005:939
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const sidebar = style({
  position: 'sticky',
  top: 0,
  alignSelf: 'start',
  height: '100vh',
  display: 'grid',
  gridTemplateRows: 'minmax(0, 1fr) auto',
  gap: vars.dimension.x3,
  padding: `${vars.dimension.x7} ${vars.dimension.x4}`,
  background: vars.color.bg.neutralMuted,
  boxShadow: `inset -1px 0 ${vars.color.bg.neutralWeakPressed}`,
});

// 창이 낮아져도 Account는 하단에 두고 메뉴만 스크롤한다.
export const scroll = style({
  overflowY: 'auto',
});

export const logo = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  paddingInline: vars.dimension.x2,
  marginBottom: vars.dimension.x7,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '26px',
});

export const badge = style({
  padding: `${vars.dimension.x1} ${vars.dimension.x2_5}`,
  borderRadius: vars.radius.full,
  color: vars.color.fg.brandContrast,
  background: vars.color.bg.brandWeak,
  fontSize: 13,
  lineHeight: '16px',
});

export const menu = style({
  display: 'grid',
  gap: vars.dimension.x1,
});

export const link = style({
  display: 'flex',
  alignItems: 'center',
  minHeight: 44,
  paddingInline: vars.dimension.x3_5,
  borderRadius: vars.radius.r2_5,
  color: vars.color.fg.neutralMuted,
  fontSize: 15,
  fontWeight: 500,
  ':focus-visible': { outlineOffset: -2 },
  selectors: {
    '&:hover:not([aria-current])': { background: vars.color.bg.neutralWeakPressed },
    '&[aria-current]': {
      background: vars.color.bg.brandWeak,
      color: vars.color.fg.brandContrast,
      fontWeight: 700,
    },
  },
});
