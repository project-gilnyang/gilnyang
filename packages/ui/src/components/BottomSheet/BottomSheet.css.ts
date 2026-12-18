// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: packages/ui/src/components/BottomSheet/BottomSheet.css.ts
// 🔨 상태: 공통 BottomSheet 스타일 — 기존 theme 토큰 사용.
// 🔗 협력 및 연결 — BottomSheet.tsx, packages/theme.
// ══════════════════════════════════════════════════════════════
import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  background: vars.color.bg.overlay,
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      selectors: {
        '&[data-vaul-overlay][data-state="open"], &[data-vaul-overlay][data-state="closed"]': {
          animationDuration: '0.01ms',
          transitionDuration: '0.01ms',
        },
      },
    },
  },
});

export const content = style({
  position: 'fixed',
  right: 0,
  bottom: 0,
  left: 0,
  zIndex: 1001,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  width: 'min(100vw, 430px)',
  maxHeight: 'calc(100dvh - env(safe-area-inset-top, 0px))',
  marginInline: 'auto',
  overflow: 'hidden',
  paddingTop: vars.dimension.x4,
  paddingRight: vars.spacingX.globalGutter,
  paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
  paddingLeft: vars.spacingX.globalGutter,
  border: 0,
  borderTopLeftRadius: vars.radius.r6,
  borderTopRightRadius: vars.radius.r6,
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
  background: vars.color.bg.layerFloating,
  color: vars.color.fg.neutral,
  boxSizing: 'border-box',
  outline: 'none',
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      selectors: {
        '&[data-vaul-drawer][data-state="open"], &[data-vaul-drawer][data-state="closed"]': {
          animationDuration: '0.01ms',
          transitionDuration: '0.01ms',
        },
      },
    },
  },
});

export const handle = style({
  position: 'relative',
  flex: '0 0 auto',
  width: vars.dimension.x10,
  height: vars.dimension.x1,
  minHeight: vars.dimension.x1,
  marginInline: 'auto',
  borderRadius: vars.radius.r0_5,
  background: vars.color.fg.disabled,
  opacity: 1,
  touchAction: 'pan-y',
  selectors: {
    '&[data-vaul-handle]': {
      width: vars.dimension.x10,
      height: vars.dimension.x1,
      minHeight: vars.dimension.x1,
      borderRadius: vars.radius.r0_5,
      background: vars.color.fg.disabled,
      opacity: 1,
    },
  },
});

globalStyle(`${handle} [data-vaul-handle-hitarea]`, {
  width: 'max(100%, 44px)',
  height: 'max(100%, 44px)',
});

export const header = style({
  display: 'grid',
  flex: '0 0 auto',
  gap: vars.dimension.x2,
});

export const title = style({
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '25px',
});

export const description = style({
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '22px',
});

export const body = style({
  minHeight: 0,
  flex: '0 1 auto',
  overflowX: 'hidden',
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  // 전역 focus-visible outline(2px + offset 2px)이 스크롤 경계에서 잘리지 않게 여유를 둔다.
  margin: '-4px',
  padding: vars.dimension.x1,
  WebkitOverflowScrolling: 'touch',
});

export const footer = style({
  flex: '0 0 auto',
});

export const visuallyHidden = style({
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
});
