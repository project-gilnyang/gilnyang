import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
const { color, dimension: s } = vars;
export const header = style({
  display: 'grid',
  placeItems: 'center',
  height: 56,
  position: 'relative',
  fontWeight: 700,
  fontSize: 18,
});
export const back = style({
  position: 'absolute',
  left: s.x1_5,
  width: 44,
  height: 44,
  display: 'grid',
  placeItems: 'center',
});
export const article = style({ padding: `${s.x5} ${s.x4} ${s.x10}`, overflowWrap: 'anywhere' });
export const title = style({
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '28px',
  whiteSpace: 'pre-wrap',
});
export const date = style({
  display: 'block',
  fontSize: 13,
  lineHeight: '16px',
  color: color.fg.neutralMuted,
  marginTop: s.x2,
});
export const body = style({
  whiteSpace: 'pre-wrap',
  fontSize: 15,
  lineHeight: '24px',
  borderTop: `1px solid ${color.bg.neutralWeak}`,
  marginTop: s.x3_5,
  paddingTop: s.x5,
});
export const link = style({
  color: color.fg.informativeContrast,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
});
export const loading = style([article, { display: 'grid', gap: s.x4 }]);
