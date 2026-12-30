import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
const { color, radius, dimension: space } = vars;

export const columns = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 480fr) minmax(0, 616fr)',
  alignItems: 'start',
  gap: space.x6,
});
export const stack = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x4,
  minWidth: 0,
});
export const panel = style([
  stack,
  {
    border: `1px solid ${color.stroke.neutralWeak}`,
    borderRadius: radius.r4,
    background: color.bg.layerDefault,
    padding: space.x6,
    overflowWrap: 'anywhere',
  },
]);
export const heading = style({ fontSize: 18, fontWeight: 700, lineHeight: '22px' });
export const infoRow = style({
  display: 'grid',
  gridTemplateColumns: '120px minmax(0, 1fr)',
  alignItems: 'center',
  paddingBlock: 13,
  borderBottom: `1px solid ${color.bg.neutralWeakPressed}`,
  fontSize: 15,
  lineHeight: '22px',
});
export const label = style({ fontSize: 14, color: color.fg.neutralMuted, fontWeight: 500 });
export const applicant = style({ textDecoration: 'underline', textUnderlineOffset: 3 });
export const introTitle = style({ fontSize: 15, fontWeight: 700, lineHeight: '19px' });
export const intro = style({
  whiteSpace: 'pre-wrap',
  fontSize: 15,
  lineHeight: '22px',
  borderRadius: radius.r3,
  padding: `${space.x3_5} ${space.x4}`,
  background: color.bg.neutralMuted,
});
export const actions = style({
  display: 'flex',
  justifyContent: 'flex-end',
  gap: space.x3,
  marginTop: space.x6,
});
export const action = style({ width: 140 });
export const gallery = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
  gap: space.x3,
  rowGap: space.x4,
});
export const photo = style({
  display: 'block',
  width: '100%',
  aspectRatio: '1',
  borderRadius: radius.r3,
  overflow: 'hidden',
  cursor: 'zoom-in',
  padding: 0,
  background: 'transparent',
  border: 0,
  ':focus-visible': { outline: `2px solid ${color.stroke.brandSolid}`, outlineOffset: 2 },
});
export const hint = style({ fontSize: 13, lineHeight: '16px', color: color.fg.neutralMuted });
export const dialog = style({
  margin: 'auto',
  background: color.bg.layerDefault,
  color: color.fg.neutral,
  borderRadius: radius.r4,
  border: 0,
  padding: space.x4,
  width: 'min(90vw, 1100px)',
  maxHeight: '95vh',
  '::backdrop': { background: color.bg.overlay },
});
export const enlarged = style({ height: 'min(75vh, 900px)' });
globalStyle(`${enlarged} img`, { objectFit: 'contain' });
export const close = style({ display: 'flex', justifyContent: 'flex-end', marginTop: space.x3 });
export const notFound = style([
  stack,
  { alignItems: 'center', justifyContent: 'center', minHeight: 300 },
]);
