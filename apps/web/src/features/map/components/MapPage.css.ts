// ══════════════════════════════════════════════════════════════
// 👤 담당: C — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/map/components/MapPage.css.ts
// 🔨 상태: 1단계 구현. Figma ①·①-1 치수 기준 (시안 430×932). 렌더링 확인 전.
// 🔗 협력 및 연결 — MapPage.tsx.
// 📚 근거 — 03 §4 화면 ①~③·①-1, 00 §4.1 색 · 간격.
//
// 버튼 위치(bottom 346·406·462)는 하단 시트가 있던 시안 좌표를 아래 기준으로 옮긴 값이다.
// 목록 시트가 접히면 버튼이 따라 내려오고(155px), 펼치면 칩 · 버튼을 숨긴다(page의 data-sheet).
// z-index: TabBar 10 > 지도 위 버튼 6 > 0마리 시트 5. (TabBar 실제 높이 64px, 아래 여백 12px)
// 색 · 모서리는 @gilnyang/theme의 vars를 쓴다 (새 색 추가 금지). 그림자 · 투명 흰색은 시안 값을 그대로 썼다.

import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

// 시안(430×932) 좌표를 아래 기준 오프셋으로 옮긴 값이다. TabBar(z 10)·시트(z 5)보다 버튼이 위다.
const FLOAT_Z = 6;

// 목록 시트 단계에 맞춘다: 펼침이면 숨기고, 접힘이면 261 - 106만큼 내린다.
const hideWhenFull = { '[data-sheet="full"] &': { visibility: 'hidden' } } as const;
const followSheet = {
  ...hideWhenFull,
  '[data-sheet="collapsed"] &': { translate: '0 155px' },
} as const;

export const page = style({
  position: 'relative',
  width: '100%',
  height: '100dvh',
  overflow: 'hidden',
});

export const map = style({
  position: 'absolute',
  inset: 0,
});

export const pin = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 44,
  height: 44,
  borderRadius: vars.radius.full,
  border: `4px solid ${vars.color.fg.brand}`,
  background: vars.color.bg.layerDefault,
  fontSize: 22,
  lineHeight: 1,
  cursor: 'pointer',
});

export const spotPin = style([pin, { borderColor: vars.color.fg.positive }]);

export const chips = style({
  position: 'absolute',
  top: 14,
  left: 16,
  zIndex: FLOAT_Z,
  display: 'flex',
  gap: 8,
  selectors: hideWhenFull,
});

export const chip = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    height: 33,
    padding: '6px 16px',
    borderRadius: vars.radius.full,
    border: `1px solid ${vars.color.fg.brand}`,
    background: vars.color.bg.brandWeak,
    color: vars.color.fg.brandContrast,
    fontSize: 14,
    fontWeight: 700,
    lineHeight: '19px',
    boxShadow: '0 2px 6px #00000014',
  },
  variants: {
    active: {
      true: {},
      false: {
        borderColor: 'transparent',
        background: vars.color.bg.layerDefault,
        color: vars.color.fg.neutralMuted,
      },
    },
  },
});

export const research = style({
  position: 'absolute',
  top: 62,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: FLOAT_Z,
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  height: 40,
  padding: '0 18px',
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.bg.brandWeak,
  color: vars.color.fg.brandContrast,
  fontSize: 15,
  fontWeight: 700,
  whiteSpace: 'nowrap',
  boxShadow: '0 2px 8px #0000001f',
  cursor: 'pointer',
  selectors: hideWhenFull,
});

export const researchIcon = style({ width: 18, height: 18 });

export const floatButton = recipe({
  base: {
    position: 'absolute',
    right: 18,
    zIndex: FLOAT_Z,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    border: 'none',
    borderRadius: vars.radius.full,
    background: '#FFFFFFF2',
    color: vars.color.fg.neutral,
    boxShadow: '0 2px 8px #0000001f',
    cursor: 'pointer',
    selectors: followSheet,
  },
  variants: {
    position: {
      heart: { bottom: 462 },
      gps: { bottom: 406 },
    },
    active: {
      true: { background: vars.color.bg.brandWeak, color: vars.color.fg.brandContrast },
      false: {},
    },
  },
});

export const floatIcon = style({ width: 18, height: 18 });

export const plusButton = style({
  position: 'absolute',
  right: 14,
  bottom: 346,
  zIndex: FLOAT_Z,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 44,
  height: 44,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.bg.brandSolid,
  color: vars.color.fg.onBrandSolid,
  boxShadow: '0 2px 8px #00000024',
  cursor: 'pointer',
  selectors: followSheet,
});

export const plusIcon = style({ width: 20, height: 20 });

// 0마리 시트(①-1). TabBar(z 10)가 아래를 덮으므로 시트는 그 아래(z 5)에 둔다.
export const emptySheet = style({
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 5,
  height: 261,
  borderRadius: `${vars.radius.r6} ${vars.radius.r6} 0 0`,
  background: vars.color.bg.layerDefault,
  boxShadow: '0 -4px 16px #0000001a',
  textAlign: 'center',
});

export const emptyHandle = style({
  position: 'absolute',
  top: 10,
  left: '50%',
  transform: 'translateX(-50%)',
  width: 40,
  height: 4,
  borderRadius: 2,
  background: vars.color.bg.neutralWeak,
});

export const emptyEmoji = style({ margin: '22px 0 0', fontSize: 28, lineHeight: '34px' });

export const emptyTitle = style({
  margin: '6px 0 0',
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});

export const emptyBody = style({
  margin: '4px 0 0',
  fontSize: 15,
  lineHeight: '20px',
  color: vars.color.fg.neutralMuted,
});

export const emptyButton = style({ margin: '12px 16px 0' });
