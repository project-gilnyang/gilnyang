// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: packages/ui/src/components/Modal/Modal.css.ts
// 🔨 상태: 공통 Modal 스타일 — 기존 theme 토큰 사용.
// 🔗 협력 및 연결 — Modal.tsx, packages/theme.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  background: vars.color.bg.overlay,
});

export const content = style({
  position: 'fixed',
  top: '50%',
  left: '50%',
  zIndex: 1001,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x5,
  width: 'min(382px, calc(100vw - 32px))',
  maxHeight: 'calc(100dvh - 32px)',
  overflow: 'hidden',
  padding: vars.dimension.x6,
  border: 0,
  borderRadius: vars.radius.r5,
  background: vars.color.bg.layerFloating,
  color: vars.color.fg.neutral,
  boxSizing: 'border-box',
  transform: 'translate(-50%, -50%)',
  outline: 'none',
});

export const body = style({
  display: 'grid',
  alignContent: 'start',
  gap: vars.dimension.x4,
  minHeight: 0,
  flex: '1 1 auto',
  overflowY: 'auto',
  // 전역 focus-visible outline(2px + offset 2px)이 스크롤 경계에서 잘리지 않도록 여유를 둔다.
  margin: '-4px',
  padding: vars.dimension.x1,
});

export const header = style({
  display: 'grid',
  gap: vars.dimension.x2,
});

export const title = style({
  margin: 0,
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '25px',
});

export const description = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '22px',
});

export const actions = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.dimension.x3,
  width: '100%',
  maxWidth: '334px',
  justifySelf: 'center',
});

export const singleAction = style({
  gridTemplateColumns: 'minmax(0, 1fr)',
});

export const button = style({
  selectors: {
    '&&': {
      borderRadius: vars.radius.r3,
      fontSize: 16,
      lineHeight: '22px',
    },
  },
});

export const cancelButton = style({
  gridColumn: '1',
});
