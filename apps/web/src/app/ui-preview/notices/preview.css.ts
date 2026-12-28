import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
export const header = style({ textAlign: 'center', fontSize: 18, lineHeight: '56px' });
export const tabs = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  textAlign: 'center',
  lineHeight: '46px',
  fontSize: 16,
  borderBottom: `1px solid ${vars.color.bg.neutralWeak}`,
});
export const active = style({ borderBottom: `2px solid ${vars.color.fg.neutral}` });
export const dot = style({
  position: 'absolute',
  marginTop: 14,
  marginLeft: 4,
  width: 6,
  height: 6,
  borderRadius: vars.radius.full,
  background: vars.color.bg.brandSolid,
});
