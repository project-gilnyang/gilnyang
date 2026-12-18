// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉝ · ㉝-2 도감 정보 입력 폼 스타일 (Figma `127:228` · `630:674`)
// 📍 이 파일: apps/web/src/features/cats/components/CatRegisterForm.css.ts
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const screen = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

export const hero = style({
  position: 'relative',
  width: '100%',
  height: 360,
  overflow: 'hidden',
  background: vars.color.bg.neutralWeak,
});

export const backButton = style({
  position: 'absolute',
  top: 16,
  left: 16,
  zIndex: 5,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.14)',
  cursor: 'pointer',
});

export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 28,
  padding: `${vars.dimension.x6} ${vars.dimension.x4} 36px`,
});

export const fieldGroup = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
});

export const sectionGroup = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
});

export const coatSection = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
});

export const labelRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});

export const label = style({
  margin: 0,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
});

export const hint = style({
  fontSize: 12,
  fontWeight: 400,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

export const subLabel = style({
  margin: 0,
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const textInput = style({
  width: '100%',
  height: 52,
  padding: `0 ${vars.dimension.x4}`,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
  fontSize: 16,
  fontWeight: 400,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
  selectors: {
    '&::placeholder': { color: vars.color.fg.placeholder },
    '&:focus': {
      outline: 'none',
      borderColor: vars.color.bg.brandSolid,
    },
  },
});

export const textarea = style({
  width: '100%',
  minHeight: 120,
  padding: '14px 16px',
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
  fontSize: 16,
  fontWeight: 400,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
  resize: 'vertical',
  selectors: {
    '&::placeholder': { color: vars.color.fg.placeholder },
    '&:focus': {
      outline: 'none',
      borderColor: vars.color.bg.brandSolid,
    },
  },
});

export const counter = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
  textAlign: 'right',
});

export const chipGrid = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.dimension.x2,
});

export const earChipRow = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: vars.dimension.x2,
});

export const chip = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    padding: `0 ${vars.dimension.x4}`,
    borderRadius: vars.radius.full,
    border: '1px solid transparent',
    fontSize: 14,
    lineHeight: '19px',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  variants: {
    selected: {
      true: {
        background: vars.color.bg.brandWeak,
        borderColor: vars.color.bg.brandSolid,
        color: vars.color.fg.brandContrast,
        fontWeight: 700,
      },
      false: {
        background: vars.color.bg.layerDefault,
        borderColor: vars.color.stroke.neutralWeak,
        color: vars.color.fg.neutral,
        fontWeight: 500,
      },
    },
    fullWidth: {
      true: { width: '100%', padding: '0 8px' },
      false: {},
    },
  },
  defaultVariants: {
    selected: false,
    fullWidth: false,
  },
});

export const coatDetail = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.dimension.x2,
  padding: '12px 14px',
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
});

export const coatDetailText = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  minWidth: 0,
  fontSize: 14,
  lineHeight: '19px',
});

export const coatDetailName = style({
  fontWeight: 700,
  color: vars.color.fg.neutral,
  whiteSpace: 'nowrap',
});

export const coatDetailDesc = style({
  fontWeight: 400,
  color: vars.color.fg.neutralMuted,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const attributeBadge = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px 10px',
    borderRadius: vars.radius.full,
    fontSize: 12,
    fontWeight: 700,
    lineHeight: '16px',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  variants: {
    attribute: {
      SUN: { background: vars.color.bg.warningWeak, color: vars.color.fg.warningContrast },
      FOREST: { background: vars.color.bg.positiveWeak, color: vars.color.fg.positiveContrast },
      WATER: {
        background: vars.color.bg.informativeWeak,
        color: vars.color.fg.informativeContrast,
      },
      MOON: { background: vars.color.bg.neutralWeak, color: vars.color.fg.neutral },
    },
  },
});

export const mapBox = style({
  width: '100%',
  height: 160,
  borderRadius: vars.radius.r4,
  overflow: 'hidden',
  background: vars.color.bg.neutralWeak,
});

export const emptyMapButton = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x2,
  width: '100%',
  height: 160,
  border: `1px dashed ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r4,
  background: vars.color.bg.neutralMuted,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
});

export const locationMeta = style({
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 14,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
});

export const urgentRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.dimension.x3,
  cursor: 'pointer',
});

export const checkbox = style({
  width: 24,
  height: 24,
  margin: 0,
  accentColor: vars.color.bg.brandSolid,
  cursor: 'pointer',
  flexShrink: 0,
});

export const urgentText = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
});

export const urgentTitle = style({
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
});

export const urgentDesc = style({
  fontSize: 13,
  fontWeight: 400,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const urgentHighlight = style({
  fontWeight: 700,
  color: vars.color.fg.brandContrast,
});

export const errorBanner = style({
  margin: 0,
  padding: '12px 14px',
  borderRadius: vars.radius.r3,
  background: vars.color.bg.criticalWeak,
  color: vars.color.fg.criticalContrast,
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '18px',
});

export const submitButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x2,
  width: '100%',
  height: 52,
  border: 'none',
  borderRadius: vars.radius.r3,
  background: vars.color.bg.brandSolid,
  color: vars.color.fg.onBrandSolid,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  cursor: 'pointer',
  selectors: {
    '&:disabled': {
      background: vars.color.bg.neutralWeak,
      color: vars.color.fg.disabled,
      cursor: 'not-allowed',
    },
  },
});

export const pickerOverlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 50,
  background: vars.color.bg.layerDefault,
});
