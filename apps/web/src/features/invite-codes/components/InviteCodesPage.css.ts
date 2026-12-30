// 담당 E · MY14·MY15 수호집사 초대 코드
import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
const { color, radius, dimension: s } = vars;
export const header = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  height: 56,
});
export const title = style({ margin: 0, fontSize: 18, lineHeight: '22px', fontWeight: 700 });
export const back = style({
  position: 'absolute',
  left: s.x1,
  width: 44,
  height: 44,
  display: 'grid',
  placeItems: 'center',
  background: 'transparent',
  border: 0,
  cursor: 'pointer',
  color: color.fg.neutral,
});
export const content = style({
  paddingInline: s.x4,
  paddingTop: s.x5,
  paddingBottom: 'calc(40px + env(safe-area-inset-bottom))',
});
export const intro = style({
  fontSize: 14,
  lineHeight: '17px',
  color: color.fg.neutralMuted,
  margin: '0 0 30px',
  wordBreak: 'keep-all',
});
export const list = style({ display: 'grid', gap: s.x3, margin: 0, padding: 0, listStyle: 'none' });
export const summary = style({
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '16px',
  marginBottom: 10,
});
export const heading = style({ font: 'inherit', margin: 0 });
export const full = style({ color: color.fg.critical });
export const empty = style({ selectors: { '&&': { paddingBlock: '64px 24px' } } });
export const key = style({ display: 'block', fontSize: 48, lineHeight: '48px', marginBottom: 18 });
export const hint = style({
  fontSize: 13,
  color: color.fg.neutralMuted,
  lineHeight: '16px',
  margin: '16px 0 24px',
  wordBreak: 'keep-all',
});
export const card = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: s.x2,
  borderRadius: radius.r4,
  backgroundColor: color.bg.neutralWeak,
  minHeight: 72,
  paddingInline: s.x4,
  paddingBlock: 14,
});
export const details = style({ display: 'grid', minWidth: 0, gap: 6 });
export const code = style({
  fontSize: 18,
  lineHeight: '22px',
  fontWeight: 700,
  color: color.fg.neutral,
  userSelect: 'text',
  WebkitUserSelect: 'text',
  overflowWrap: 'anywhere',
});
export const sequence = style({ fontSize: 13, lineHeight: '16px', color: color.fg.neutralMuted });
export const usedCode = style([code, { color: color.fg.placeholder }]);
export const usedSequence = style([sequence, { color: color.fg.placeholder }]);
const action = style({
  display: 'grid',
  placeItems: 'center',
  width: 72,
  height: 36,
  flexShrink: 0,
  borderRadius: radius.r2_5,
  fontSize: 14,
  fontWeight: 500,
});
export const copy = style([
  action,
  {
    border: 0,
    cursor: 'pointer',
    color: color.fg.neutral,
    backgroundColor: color.bg.layerDefault,
    ':active': { backgroundColor: color.bg.neutralWeakPressed },
  },
]);
export const used = style([
  action,
  { color: color.fg.neutralMuted, backgroundColor: color.bg.neutralWeakPressed },
]);
