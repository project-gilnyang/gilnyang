import { globalStyle, style, styleVariants } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
const { color, radius, dimension: space } = vars;
export const header = style({
  display: 'grid',
  gap: space.x1_5,
  minHeight: 56,
  marginBottom: space.x10,
  overflowWrap: 'anywhere',
});
export const title = style({ fontSize: 26, fontWeight: 700, lineHeight: '31px' });
export const subtitle = style({ fontSize: 15, lineHeight: '18px', color: color.fg.neutralMuted });
export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  minHeight: space.x10,
  justifyContent: 'space-between',
  marginBottom: space.x4,
});
export const group = style({ display: 'flex', gap: space.x2 });
export const dash = style({ color: color.fg.placeholder });
export const filter = style({
  fontSize: 14,
  lineHeight: '17px',
  height: 35,
  borderRadius: radius.full,
  paddingInline: space.x3_5,
  border: `1px solid ${color.stroke.neutralWeak}`,
  background: color.bg.layerDefault,
  color: color.fg.neutralMuted,
  fontWeight: 500,
  cursor: 'pointer',
  ':hover': { background: color.bg.neutralMuted },
  selectors: {
    '&[aria-pressed="true"]': {
      fontWeight: 700,
      background: color.bg.brandWeak,
      borderColor: color.stroke.brandSolid,
      color: color.fg.brandContrast,
    },
  },
});
export const search = style({
  width: 280,
  height: 40,
  borderRadius: radius.r2_5,
  border: `1px solid ${color.stroke.neutralWeak}`,
  paddingInline: space.x3_5,
  fontSize: 14,
  background: color.bg.layerDefault,
  '::placeholder': { color: color.fg.placeholder },
  ':focus': { borderColor: color.stroke.neutralContrast },
});
export const inline = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.x2,
  flexWrap: 'wrap',
  overflowWrap: 'anywhere',
});
const chip = style({
  display: 'inline-flex',
  alignItems: 'center',
  height: space.x6,
  paddingInline: space.x2_5,
  borderRadius: radius.full,
  fontSize: 13,
  fontWeight: 700,
  lineHeight: '16px',
  whiteSpace: 'nowrap',
});
export const chips = styleVariants({
  PENDING: [chip, { color: color.fg.warningContrast, background: color.bg.warningWeak }],
  APPROVED: [chip, { color: color.fg.positiveContrast, background: color.bg.positiveWeak }],
  REJECTED: [chip, { color: color.fg.criticalContrast, background: color.bg.criticalWeak }],
  guardian: [chip, { color: color.fg.neutralMuted, background: color.bg.neutralWeak }],
});
export const list = style({});
// 표의 한 행에 실제 링크 하나만 두고 클릭·포커스 영역을 전체 행으로 넓힌다.
globalStyle(`${list} tbody tr`, { position: 'relative' });
globalStyle(`${list} tbody tr:not([inert]):hover`, { background: color.bg.neutralMuted });
export const viewLink = style({
  color: color.fg.neutralMuted,
  fontSize: 14,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  '::after': { content: '""', position: 'absolute', inset: 0 },
  selectors: {
    '&:focus-visible::after': {
      outline: `2px solid ${color.stroke.brandSolid}`,
      outlineOffset: -2,
    },
  },
});

// 1440 기준 나머지 480px을 닉네임 220, 동네 260으로 나눠 창 너비에 맞춰 늘린다.
globalStyle(`${list} table`, { tableLayout: 'fixed' });
globalStyle(`${list} thead th:nth-child(2)`, { width: 'calc((100% - 640px) * 11 / 24)' });
globalStyle(`${list} tbody td:nth-child(3)`, { overflowWrap: 'anywhere' });
