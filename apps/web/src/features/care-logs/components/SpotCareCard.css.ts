// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 밥자리 카드 스타일 (Figma `㊲` 175:738)
// 📍 이 파일: apps/web/src/features/care-logs/components/SpotCareCard.css.ts
// 🔨 상태: 구현(2026-12-22) — 카드 테두리 #DCDEE3 · 이름 배경 #00000080은 테마에 없어 가까운 변수를 써요.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
  padding: vars.dimension.x3,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r4,
  background: vars.color.bg.layerDefault,
});

export const imageLink = style({
  position: 'relative',
  display: 'block',
  height: 176,
  overflow: 'hidden',
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralWeak,
});

export const image = style({
  objectFit: 'cover',
});

/** 사진이 없을 때(또는 서버 필드 연결 전) 회색 자리 */
export const imagePlaceholder = style({
  position: 'absolute',
  inset: 0,
  background: vars.color.bg.neutralWeak,
});

/** 왼쪽 위: 배지를 위에, 이름을 그 아래에 쌓아요(Figma 메모). */
export const overlay = style({
  position: 'absolute',
  top: 10,
  left: 10,
  right: 10,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.dimension.x1,
});

export const badge = style({
  padding: `2px ${vars.dimension.x2}`,
  borderRadius: vars.radius.full,
  background: vars.color.bg.neutralSolid,
  fontSize: 12,
  fontWeight: 700,
  color: vars.color.fg.onNeutralSolid,
});

export const name = style({
  maxWidth: '100%',
  padding: `${vars.dimension.x1_5} ${vars.dimension.x2_5}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.overlay,
  fontSize: 14,
  fontWeight: 700,
  color: vars.color.fg.onNeutralSolid,
  // 이름은 1줄 말줄임 (Figma 메모)
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const feedButton = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: 48,
    border: '1px solid transparent',
    borderRadius: vars.radius.r3,
    fontFamily: 'inherit',
    fontSize: 16,
    fontWeight: 700,
  },
  variants: {
    tone: {
      /** 🥣 급식 기록하기 */
      primary: {
        background: vars.color.bg.brandSolid,
        color: vars.color.fg.onBrandSolid,
        cursor: 'pointer',
      },
      /** ✅ HH:MM 급식 완료 (오늘이면 누를 수 있어요) */
      done: {
        borderColor: vars.color.stroke.positiveSolid,
        background: vars.color.bg.positiveWeak,
        color: vars.color.fg.positive,
        selectors: { 'button&': { cursor: 'pointer' } },
      },
      /** 회색 읽기 전용: 이웃 급식 · 급식 기록 없음 · 예정된 돌봄 */
      muted: {
        background: vars.color.bg.neutralWeak,
        color: vars.color.fg.neutralMuted,
      },
    },
  },
});

export const memoRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  width: '100%',
  height: 40,
  padding: `0 ${vars.dimension.x2} 0 ${vars.dimension.x3}`,
  border: 'none',
  borderRadius: vars.radius.r2_5,
  background: vars.color.bg.neutralMuted,
  fontFamily: 'inherit',
  fontSize: 14,
  textAlign: 'left',
  cursor: 'pointer',
});

export const memoText = recipe({
  base: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontWeight: 500,
  },
  variants: {
    filled: {
      // 메모가 있으면 미리보기 1줄
      true: { color: vars.color.fg.neutral },
      false: { color: vars.color.fg.neutralMuted },
    },
  },
});

export const memoChevron = style({
  width: 16,
  height: 16,
  flexShrink: 0,
  color: vars.color.fg.neutralSubtle,
});
