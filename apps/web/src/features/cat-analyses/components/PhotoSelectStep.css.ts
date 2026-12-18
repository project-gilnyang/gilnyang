// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉜ 사진 선택 스타일 (Figma `125:213` · `271:332`)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/PhotoSelectStep.css.ts
// 💡 선택 칸 테두리는 Figma `#DCDEE3`(00 §4.1 선)인데 theme 변수에 없어 `stroke.neutralWeak`를 쓴다(00 §4.1 메모의 팀 확인 항목).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const screen = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x6,
  padding: `${vars.dimension.x6} ${vars.dimension.x4} 0`,
});

export const heading = style({
  margin: 0,
  fontSize: 26,
  fontWeight: 700,
  lineHeight: '35px',
  color: vars.color.fg.neutral,
});

export const options = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
});

export const option = style({
  appearance: 'none',
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x4,
  width: '100%',
  padding: vars.dimension.x4,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r4,
  background: vars.color.bg.layerDefault,
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:active': { background: vars.color.bg.neutralMuted },
  },
});

export const iconBox = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    flexShrink: 0,
    borderRadius: 14,
  },
  variants: {
    tone: {
      brand: { background: vars.color.bg.brandWeak },
      neutral: { background: vars.color.bg.neutralWeak },
    },
  },
});

export const cameraIcon = style({
  width: 28,
  height: 28,
  color: vars.color.fg.brand,
});

/** Figma 사진 아이콘 선 색은 `#555D6D` */
export const photoIcon = style({
  width: 28,
  height: 28,
  color: vars.color.fg.neutralMuted,
});

export const texts = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.dimension.x1,
  minWidth: 0,
});

export const optionTitle = style({
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

export const optionDesc = style({
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const optionEmphasis = style({
  fontWeight: 700,
  color: vars.color.fg.brandContrast,
});

export const hiddenInput = style({
  display: 'none',
});

/** ㉜-4 스낵바(Figma `271:352`): `#2A3038`, 문구만 */
export const snackbar = style({
  position: 'fixed',
  left: '50%',
  bottom: vars.dimension.x8,
  transform: 'translateX(-50%)',
  width: `calc(min(100vw, 430px) - ${vars.dimension.x8})`,
  margin: 0,
  padding: `${vars.dimension.x3} ${vars.dimension.x4}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralSolid,
  fontSize: 14,
  lineHeight: '19px',
  color: vars.color.fg.onNeutralSolid,
});
