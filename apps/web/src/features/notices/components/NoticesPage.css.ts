import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
const { color, radius, dimension: s } = vars;
export const list = style({ listStyle: 'none', paddingInline: s.x4 });
export const row = style({
  display: 'grid',
  gridTemplateColumns: '40px minmax(0,1fr) 16px',
  alignItems: 'center',
  gap: s.x3,
  minHeight: 76,
  paddingBlock: s.x4,
  borderBottom: `1px solid ${color.bg.neutralWeak}`,
});
export const icon = style({
  display: 'grid',
  placeItems: 'center',
  height: 40,
  borderRadius: radius.full,
  background: color.bg.neutralWeak,
  fontSize: 20,
});
export const text = style({
  display: 'grid',
  gap: s.x1_5,
  fontSize: 15,
  lineHeight: '18px',
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
});
export const date = style({ fontSize: 13, color: color.fg.neutralMuted, lineHeight: '16px' });
export const dot = style({
  width: 8,
  height: 8,
  background: color.bg.brandSolid,
  borderRadius: radius.full,
});
export const empty = style({
  display: 'grid',
  justifyItems: 'center',
  gap: s.x5,
  paddingTop: 'min(24dvh,226px)',
});
export const megaphone = style({ fontSize: 56, lineHeight: 1 });
export const loading = style({ paddingInline: s.x4 });
export const sentinel = style({ height: 1 });

globalStyle(`${empty} > div`, { paddingBlock: 0 });
globalStyle(`${empty} > div > p:first-child`, { fontSize: 18 });
