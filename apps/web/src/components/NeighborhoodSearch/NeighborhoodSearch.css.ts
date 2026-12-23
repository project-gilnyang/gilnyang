import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  minHeight: '100%',
  padding: `${vars.dimension.x4} ${vars.spacingX.globalGutter}`,
  color: vars.color.fg.neutral,
});

export const searchBox = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  width: '100%',
  height: 48,
  padding: `0 ${vars.dimension.x4}`,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
  textAlign: 'left',
  selectors: {
    '&:focus-within': { border: `2px solid ${vars.color.stroke.neutralContrast}` },
  },
});

export const icon = style({
  flexShrink: 0,
  width: 20,
  height: 20,
  color: vars.color.fg.neutralSubtle,
});

export const input = style({
  flex: 1,
  minWidth: 0,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  // 16px보다 작으면 iOS Safari가 입력할 때 화면을 확대한다.
  fontSize: 16,
  '::placeholder': { color: vars.color.fg.placeholder },
});

export const selectedName = style({
  fontSize: 16,
});

export const clear = style({
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  width: 20,
  height: 20,
  padding: 0,
  border: 'none',
  borderRadius: '50%',
  background: vars.color.fg.placeholder,
  color: vars.color.bg.layerDefault,
});

export const clearIcon = style({
  width: 14,
  height: 14,
});

export const guide = style({
  padding: vars.dimension.x4,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  lineHeight: '20px',
});

export const guideTitle = style({
  margin: 0,
  fontSize: 14,
  fontWeight: 700,
});

export const guideList = style({
  display: 'grid',
  gap: vars.dimension.x2,
  margin: `${vars.dimension.x3} 0`,
  paddingLeft: vars.dimension.x4,
  listStyle: 'disc',
});

export const guideNote = style({
  margin: 0,
  fontSize: 13,
});

export const count = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});

export const list = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const item = style({
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.color.stroke.neutralSubtle}` },
  },
});

export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x3,
  width: '100%',
  padding: `${vars.dimension.x3} 0`,
  border: 'none',
  background: 'transparent',
  textAlign: 'left',
});

export const pin = style({
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  width: 36,
  height: 36,
  borderRadius: '50%',
  background: vars.color.bg.neutralWeak,
});

export const texts = style({
  display: 'grid',
  flex: 1,
  minWidth: 0,
});

export const name = style({
  fontSize: 16,
  fontWeight: 700,
});

export const nameTaken = style([name, { color: vars.color.fg.placeholder }]);

export const mark = style({
  background: 'transparent',
  color: vars.color.fg.brandContrast,
});

globalStyle(`${nameTaken} ${mark}`, {
  color: 'inherit',
});

export const sub = style({
  color: vars.color.fg.neutralMuted,
  fontSize: 12,
});

export const badge = style({
  flexShrink: 0,
  padding: `${vars.dimension.x1} ${vars.dimension.x2}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralWeak,
  color: vars.color.fg.neutralMuted,
  fontSize: 12,
});

export const description = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
});

export const note = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});

export const footer = style({
  marginTop: 'auto',
});
