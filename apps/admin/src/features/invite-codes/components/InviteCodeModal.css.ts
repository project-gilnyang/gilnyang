// 담당 E · A7 운영자 초대 코드
import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
const { color, dimension: space, radius } = vars;
export const field = style({
  display: 'grid',
  gap: space.x3,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '17px',
  minWidth: 0,
});
const control = style({
  height: 48,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r3,
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
  selectors: { '&:focus-within': { borderColor: color.stroke.focusRing } },
});
export const stepper = style([control, { justifyContent: 'space-between', fontSize: 16 }]);
export const step = style({
  width: 48,
  height: '100%',
  fontSize: 20,
  cursor: 'pointer',
  background: 'transparent',
  border: 0,
  ':disabled': { cursor: 'default', color: color.fg.disabled },
  ':focus-visible': { outline: `2px solid ${color.stroke.focusRing}`, outlineOffset: -3 },
  ':first-child': { borderRight: `1px solid ${color.stroke.neutralWeak}` },
  ':last-child': { borderLeft: `1px solid ${color.stroke.neutralWeak}` },
});
export const memo = style([control, { paddingInline: space.x4, gap: space.x2 }]);
export const input = style({
  minWidth: 0,
  flex: 1,
  height: '100%',
  fontSize: 15,
  fontWeight: 400,
  border: 0,
  background: 'transparent',
  outline: 'none',
});
export const counter = style({ fontSize: 12, fontWeight: 400, color: color.fg.neutralMuted });
export const revoke = style({ overflowWrap: 'anywhere' });
export const warning = style({
  margin: 0,
  fontSize: 15,
  lineHeight: '22px',
  color: color.fg.neutralMuted,
});
