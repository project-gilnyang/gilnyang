import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  height: 240,
  overflow: 'hidden',
  borderRadius: vars.radius.r4,
});

export const dot = style({
  width: 16,
  height: 16,
  border: `3px solid ${vars.color.bg.layerDefault}`,
  borderRadius: '50%',
  background: vars.color.bg.brandSolid,
});

export const badge = style({
  padding: `${vars.dimension.x1} ${vars.dimension.x3}`,
  borderRadius: 999,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.brand,
  fontSize: 13,
  fontWeight: 700,
});
