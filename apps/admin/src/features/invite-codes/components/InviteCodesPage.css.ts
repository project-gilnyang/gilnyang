// 담당 E · A7 운영자 초대 코드
import { style, styleVariants } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';
const { color, radius, dimension: space } = vars;
export const header = style({
  display: 'grid',
  gap: space.x1_5,
  minHeight: 56,
  marginBottom: space.x10,
});
export const title = style({ margin: 0, fontSize: 26, fontWeight: 700, lineHeight: '31px' });
export const muted = style({
  margin: 0,
  fontSize: 15,
  lineHeight: '18px',
  color: color.fg.neutralMuted,
});
export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space.x4,
  marginBottom: space.x4,
});
export const group = style({ display: 'flex', gap: space.x2, alignItems: 'center' });
export const groupTitle = style({ fontSize: 14, fontWeight: 700, marginRight: space.x1 });
export const actions = style({ display: 'flex', alignItems: 'center', gap: space.x3 });
export const filter = style({
  fontSize: 14,
  lineHeight: '17px',
  height: 35,
  borderRadius: radius.full,
  paddingInline: space.x4,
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
  width: 260,
  height: 40,
  borderRadius: radius.r2_5,
  border: `1px solid ${color.stroke.neutralWeak}`,
  paddingInline: space.x3_5,
  fontSize: 14,
  background: color.bg.layerDefault,
  '::placeholder': { color: color.fg.placeholder },
  ':focus': { borderColor: color.stroke.neutralContrast },
});
export const issue = style({ minWidth: 99 });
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
  UNUSED: [chip, { color: color.fg.positiveContrast, background: color.bg.positiveWeak }],
  USED: [chip, { color: color.fg.neutralMuted, background: color.bg.neutralWeak }],
  REVOKED: [chip, { color: color.fg.criticalContrast, background: color.bg.criticalWeak }],
});
export const revoked = style({ color: color.fg.placeholder });
export const withdrawn = style({ color: color.fg.neutralSubtle });
export const memo = style({ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' });
export const link = style({
  color: color.fg.neutral,
  overflowWrap: 'anywhere',
  ':hover': { textDecoration: 'underline' },
});
export const revoke = style({
  padding: 0,
  border: 0,
  cursor: 'pointer',
  fontSize: 14,
  fontWeight: 700,
  color: color.fg.critical,
  background: 'transparent',
  ':hover': { textDecoration: 'underline' },
});
