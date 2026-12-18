// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉜-1 분석 중 스타일 (Figma `147:251`)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/AnalyzingStep.css.ts
// 🔨 상태: Figma의 세로 간격(제목 84 · 설명 158 · 사진 230 · 단계 526 · 목록 578 · 안내 776)을 흐름 배치로 옮겼다.
//   아래 버튼은 화면에 고정하지 않고 본문 끝에 둔다(00 §4.2). 화면이 남으면 아래로 밀린다.
//   💡 할 일 원 테두리는 Figma `#DCDEE3`인데 theme 변수에 없어 `stroke.neutralWeak`를 쓴다.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const screen = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  paddingBottom: vars.dimension.x6,
  background: vars.color.bg.layerDefault,
});

export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 9,
  padding: `28px ${vars.dimension.x4} 0`,
  marginBottom: 33,
  textAlign: 'center',
});

export const heading = style({
  margin: 0,
  fontSize: 24,
  fontWeight: 700,
  lineHeight: 1.35,
  color: vars.color.fg.neutral,
});

export const description = style({
  margin: 0,
  fontSize: 14,
  lineHeight: 1.4,
  color: vars.color.fg.neutralMuted,
});

export const progress = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1_5,
  margin: `36px ${vars.dimension.x4} 0`,
});

export const progressLabel = style({
  margin: 0,
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.4,
  color: vars.color.fg.brandContrast,
});

export const track = style({
  position: 'relative',
  height: 8,
  overflow: 'hidden',
  borderRadius: 4,
  background: vars.color.bg.neutralWeak,
});

export const fill = style({
  position: 'absolute',
  left: 0,
  top: 0,
  bottom: 0,
  borderRadius: 4,
  background: vars.color.bg.brandSolid,
  transition: 'width 0.3s ease-out',
  '@media': {
    '(prefers-reduced-motion: reduce)': { transition: 'none' },
  },
});

export const steps = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  margin: `20px ${vars.dimension.x4} 0`,
  padding: vars.dimension.x4_5,
  borderRadius: vars.radius.r4,
  background: vars.color.bg.neutralWeak,
  listStyle: 'none',
});

export const step = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x3,
  height: 24,
});

const mark = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 24,
  height: 24,
  flexShrink: 0,
  borderRadius: 12,
} as const;

export const doneMark = style({
  ...mark,
  background: vars.color.bg.positiveSolid,
  fontSize: 14,
  fontWeight: 700,
  color: vars.color.fg.onBrandSolid,
});

export const todoMark = style({
  ...mark,
  border: `2px solid ${vars.color.stroke.neutralWeak}`,
  background: vars.color.bg.layerDefault,
});

export const stepLabel = recipe({
  base: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 1.4,
  },
  variants: {
    state: {
      done: { fontWeight: 500, color: vars.color.fg.neutral },
      active: { fontWeight: 700, color: vars.color.fg.neutral },
      todo: { fontWeight: 500, color: vars.color.fg.neutralMuted },
    },
  },
});

export const stepBadge = recipe({
  base: {
    flexShrink: 0,
    fontSize: 13,
    fontWeight: 700,
    lineHeight: 1.4,
  },
  variants: {
    state: {
      done: { color: vars.color.fg.positive },
      active: { color: vars.color.fg.brandContrast },
      todo: {},
    },
  },
});

export const notice = style({
  margin: `18px ${vars.dimension.x4} 0`,
  fontSize: 13,
  lineHeight: 1.4,
  textAlign: 'center',
  color: vars.color.fg.neutralMuted,
});

export const bottom = style({
  marginTop: 'auto',
  padding: `${vars.dimension.x8} ${vars.dimension.x4} 0`,
});
