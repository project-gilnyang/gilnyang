// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㊺ 카드 발급 오버레이 스타일 (Figma `188:318`)
// 📍 이 파일: apps/web/src/features/cats/components/CatCardRevealOverlay.css.ts
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const cardReveal = keyframes({
  '0%': {
    opacity: 0,
    transform: 'translateY(16px) scale(0.94)',
  },
  '100%': {
    opacity: 1,
    transform: 'translateY(0) scale(1)',
  },
});

export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 60,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '24px 16px 32px',
  background: 'rgba(0, 0, 0, 0.46)',
  overflowY: 'auto',
});

export const frame = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 12,
  width: '100%',
  maxWidth: 408,
});

export const closeRow = style({
  display: 'flex',
  justifyContent: 'flex-end',
  width: '100%',
});

export const closeButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
  cursor: 'pointer',
});

export const banner = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 4,
  width: '100%',
  maxWidth: 358,
  padding: '16px 20px',
  border: '1px solid #ffd3ba',
  borderRadius: vars.radius.r4,
  background: vars.color.bg.layerDefault,
  textAlign: 'center',
});

export const bannerTitle = style({
  margin: 0,
  fontSize: 20,
  fontWeight: 700,
  lineHeight: '28px',
  color: vars.color.fg.neutral,
});

export const bannerSubtitle = style({
  margin: 0,
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '21px',
  color: vars.color.fg.neutralMuted,
});

export const cardStage = style({
  width: 358,
  maxWidth: '100%',
  animation: `${cardReveal} 360ms cubic-bezier(0.22, 1, 0.36, 1) both`,
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      animation: 'none',
    },
  },
});
