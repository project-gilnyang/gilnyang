import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'grid',
  gap: vars.dimension.x4,
  justifyItems: 'center',
  padding: vars.dimension.x4,
});

export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: vars.dimension.x2,
});

export const phone = style({
  width: 390,
  maxWidth: '100%',
  height: 700,
  overflow: 'auto',
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
});

export const result = style({
  maxWidth: '100%',
  whiteSpace: 'pre-wrap',
});
