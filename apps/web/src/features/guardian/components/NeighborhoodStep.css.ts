// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 활동 동네 단계 스타일 (거점 1 · 2 칸)
// 📍 이 파일: apps/web/src/features/guardian/components/NeighborhoodStep.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `㉖` 98:25 · `㉗` 98:50 · 거점 2 설정 92:119 값.
//    테두리 #DCDEE3은 stroke.neutralWeak, 거점 2 추가 칸 점선 #B0B3BA는 fg.placeholder 색이에요.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const slotList = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
});

/**
 * 거점 칸
 * - empty: 거점 1 아직 없음(흰 바탕 · 점선)
 * - filled: 동네 설정됨(흰 바탕 · 실선)
 * - addable: 거점 2 추가 가능(회색 바탕 · 진한 점선, 칸 전체를 누름)
 * - locked: 거점 1이 없어 거점 2를 못 고름(회색 바탕 · 점선 · 흐린 글자)
 */
export const slot = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: vars.dimension.x2,
    width: '100%',
    minHeight: 68,
    padding: `${vars.dimension.x3_5} ${vars.dimension.x4}`,
    borderRadius: vars.radius.r3,
    textAlign: 'left',
    font: 'inherit',
  },
  variants: {
    state: {
      empty: {
        border: `1px dashed ${vars.color.stroke.neutralWeak}`,
        background: vars.color.bg.layerDefault,
      },
      filled: {
        border: `1px solid ${vars.color.stroke.neutralWeak}`,
        background: vars.color.bg.layerDefault,
      },
      addable: {
        border: `1px dashed ${vars.color.fg.placeholder}`,
        background: vars.color.bg.neutralMuted,
        cursor: 'pointer',
      },
      locked: {
        border: `1px dashed ${vars.color.stroke.neutralWeak}`,
        background: vars.color.bg.neutralMuted,
      },
    },
  },
});

export const slotTexts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1,
  minWidth: 0,
});

export const slotLabel = recipe({
  base: { margin: 0, fontSize: 12, lineHeight: '15px' },
  variants: {
    tone: {
      brand: { fontWeight: 700, color: vars.color.fg.brandContrast },
      muted: { fontWeight: 500, color: vars.color.fg.neutralMuted },
      disabled: { fontWeight: 500, color: vars.color.fg.placeholder },
    },
  },
});

export const slotValue = recipe({
  base: {
    margin: 0,
    overflow: 'hidden',
    fontSize: 14,
    lineHeight: '19px',
    textOverflow: 'ellipsis',
    whiteSpace: 'pre',
  },
  variants: {
    tone: {
      filled: { fontWeight: 500, color: vars.color.fg.neutral },
      prompt: { fontWeight: 500, color: vars.color.fg.neutralMuted },
      muted: { fontWeight: 400, color: vars.color.fg.neutralMuted },
      disabled: { fontWeight: 400, color: vars.color.fg.placeholder },
    },
  },
});

export const slotActions = style({
  display: 'flex',
  flexShrink: 0,
  gap: vars.dimension.x1_5,
  alignItems: 'center',
});

/** `동네 검색` · `변경` 작은 버튼 (주황 연한 바탕) */
export const chipButton = style({
  padding: `7px ${vars.dimension.x3_5}`,
  border: 'none',
  borderRadius: vars.radius.r2,
  background: vars.color.bg.brandWeak,
  color: vars.color.fg.brandContrast,
  fontSize: 12,
  fontWeight: 700,
  lineHeight: '16px',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
});

/** 거점 2 지우기 `×` (회색 바탕, 아이콘 10px) */
export const removeButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: `7px ${vars.dimension.x2_5}`,
  border: 'none',
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralWeak,
  color: vars.color.fg.neutralMuted,
  cursor: 'pointer',
});

export const removeIcon = style({ width: 10, height: 16, strokeWidth: 2.5 });

export const note = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});
