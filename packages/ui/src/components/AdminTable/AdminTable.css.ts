// 담당 E · 정책 05 §6.7. 셀 내용이 길거나 이미지가 들어와도 행 높이를 제한하지 않는다.
import { globalStyle, keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const frame = style({
  overflowX: 'auto',
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
});

export const caption = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

export const table = style({
  width: '100%',
  borderSpacing: 0,
  textAlign: 'left',
});

globalStyle(`${table} > thead > tr > th`, {
  padding: `${vars.dimension.x3_5} ${vars.dimension.x4}`,
  textAlign: 'inherit',
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '20px',
  background: vars.color.bg.neutralMuted,
  color: vars.color.fg.neutralMuted,
});

globalStyle(`${table} > tbody > tr > td`, {
  padding: `${vars.dimension.x4_5} ${vars.dimension.x4}`,
  fontSize: 15,
  lineHeight: '24px',
  borderTop: `1px solid ${vars.color.bg.neutralWeakPressed}`,
});

export const footer = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.dimension.x4,
  marginTop: vars.dimension.x4,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});

export const empty = style({
  minHeight: 258,
  justifyContent: 'center',
});

export const message = style({
  display: 'block',
  color: vars.color.fg.neutralMuted,
  fontSize: 15,
  lineHeight: '18px',
  fontWeight: 500,
});

const pulse = keyframes({
  from: { opacity: 1 },
  to: { opacity: 0.45 },
});

export const placeholder = style({
  display: 'block',
  width: '75%',
  height: vars.dimension.x3,
  marginBlock: vars.dimension.x1_5,
  borderRadius: vars.radius.r1,
  background: vars.color.bg.neutralWeakPressed,
  selectors: {
    'th &': { marginBlock: vars.dimension.x1 },
  },
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${pulse} 1s ease-in-out infinite alternate`,
    },
  },
});
