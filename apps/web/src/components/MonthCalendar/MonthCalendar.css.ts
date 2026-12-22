// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 월간 달력 스타일 (Figma `㊴` 175:751)
// 📍 이 파일: apps/web/src/components/MonthCalendar/MonthCalendar.css.ts
// 🔨 상태: 구현(2026-12-22) — Figma 값. 앞뒤 달 날짜 #C7CCD1은 테마에 없어 가장 가까운 fg.disabled를 써요.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

/** 칸 하나의 너비 (Figma 44px, 7칸을 양끝 맞춤) */
const CELL_WIDTH = 44;

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
});

export const header = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: 28,
});

/** 아이콘은 24px이지만 누르는 영역은 40px로 넓혀요(바깥 여백 -8px로 자리는 그대로). */
export const navButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  margin: -8,
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { color: vars.color.fg.disabled, cursor: 'default' },
  },
});

export const navIcon = style({
  width: 24,
  height: 24,
});

export const titleGroup = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
});

export const title = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  color: vars.color.fg.neutral,
});

export const todayChip = style({
  padding: `${vars.dimension.x1_5} ${vars.dimension.x3}`,
  border: 'none',
  borderRadius: vars.radius.r4,
  background: vars.color.bg.neutralWeak,
  fontFamily: 'inherit',
  fontSize: 13,
  fontWeight: 700,
  color: vars.color.fg.neutralMuted,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { color: vars.color.fg.disabled, cursor: 'default' },
  },
});

export const row = style({
  display: 'flex',
  justifyContent: 'space-between',
});

export const weekday = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: CELL_WIDTH,
  height: 24,
  fontSize: 13,
  fontWeight: 500,
  color: vars.color.fg.neutralMuted,
});

export const dayCell = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.dimension.x0_5,
  width: CELL_WIDTH,
});

export const dayButton = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    padding: 0,
    border: 'none',
    borderRadius: vars.radius.r5,
    background: 'none',
    fontFamily: 'inherit',
    fontSize: 16,
    fontWeight: 500,
    color: vars.color.fg.neutral,
    cursor: 'pointer',
    selectors: {
      '&:disabled': { cursor: 'default' },
    },
  },
  variants: {
    tone: {
      /** 이 달 · 범위 안 */
      normal: {},
      /** 앞뒤 달 날짜 (Figma #C7CCD1 → 테마의 가까운 색) */
      otherMonth: { color: vars.color.fg.disabled },
      /** 이 달이지만 범위 밖 (정책 04 §6.1 #B0B3BA) */
      outOfRange: { color: vars.color.fg.placeholder },
      /** 선택한 날 */
      selected: {
        background: vars.color.bg.brandSolid,
        fontWeight: 700,
        color: vars.color.fg.onBrandSolid,
      },
    },
  },
  defaultVariants: { tone: 'normal' },
});

/** 급식 기록이 있는 날 아래 주황 점. 없으면 자리만 남겨 줄 높이를 맞춰요. */
export const dot = recipe({
  base: {
    width: 4,
    height: 4,
    borderRadius: vars.radius.full,
    background: vars.color.fg.brand,
  },
  variants: {
    visible: {
      true: {},
      false: { visibility: 'hidden' },
    },
  },
});
