// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract Snackbar 스타일
// 📍 이 파일: packages/ui/src/components/Snackbar/Snackbar.css.ts
// 🔗 협력 및 연결 — Snackbar.tsx, packages/theme.
// 📚 근거 — Figma Snackbar, 정책 00 §4.2·05 §3.2.
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const enter = keyframes({
  from: { opacity: 0, transform: 'translateY(4px)' },
  to: { opacity: 1, transform: 'translateY(0)' },
});

const exit = keyframes({
  from: { opacity: 1, transform: 'translateY(0)' },
  to: { opacity: 0, transform: 'translateY(4px)' },
});

export const host = style({
  display: 'flex',
  justifyContent: 'center',
  width: '100%',
  pointerEvents: 'none',
});

export const announcementRegion = style({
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

export const message = style({
  display: 'flex',
  alignItems: 'center',
  width: 'min(398px, calc(100vw - 32px), 100%)',
  minHeight: '44px',
  paddingBlock: vars.dimension.x3,
  paddingInline: vars.dimension.x4,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralSolid,
  color: vars.color.fg.onNeutralSolid,
  fontFamily: vars.typography.fontFamily,
  fontSize: '14px',
  fontWeight: 400,
  lineHeight: '19px',
  textAlign: 'left',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
  animation: `${enter} 160ms ease-out both`,
  pointerEvents: 'none',
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      animationDuration: '1ms',
    },
  },
});

export const messageExiting = style({
  animation: `${exit} ${160}ms ease-in both`,
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      animationDuration: '1ms',
    },
  },
});
