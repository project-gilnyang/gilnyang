// 담당 E · Figma 1005:807. Account 전용 버튼은 32px.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const box = style({
  display: 'grid',
  gap: vars.dimension.x3,
  minWidth: 0,
  padding: vars.dimension.x3_5,
  background: vars.color.bg.layerDefault,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
});

export const label = style({
  color: vars.color.fg.neutralMuted,
  fontSize: 12,
  lineHeight: '14px',
});

export const value = style({
  marginTop: vars.dimension.x0_5,
  overflowWrap: 'anywhere',
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '17px',
});

export const action = style({
  height: vars.dimension.x8,
  fontSize: 13,
  fontWeight: 500,
  background: vars.color.bg.neutralWeak,
  color: vars.color.fg.neutralMuted,
  borderRadius: vars.radius.r2,
  ':disabled': { color: vars.color.fg.neutralSubtle },
  selectors: {
    '&:hover:enabled': { background: vars.color.bg.neutralWeakPressed },
  },
});
