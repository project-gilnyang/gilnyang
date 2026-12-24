// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 완료 화면 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/PromotionDoneView.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `㉛` 98:142 · 동네 2곳 104:2 값.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.dimension.x6,
  // 헤더(56) 아래 120
  padding: `120px ${vars.dimension.x5} calc(84px + env(safe-area-inset-bottom, 0px))`,
  textAlign: 'center',
});

export const illustration = style({
  position: 'relative',
  width: 124,
  height: 124,
});

export const shield = style({
  position: 'absolute',
  top: 0,
  left: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 116,
  height: 116,
  borderRadius: vars.radius.full,
  background: vars.color.bg.positiveWeak,
  fontSize: 56,
  lineHeight: 1,
});

export const check = style({
  position: 'absolute',
  top: 82,
  left: 86,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  border: `3px solid ${vars.color.bg.layerDefault}`,
  borderRadius: vars.radius.full,
  background: vars.color.bg.positiveSolid,
  color: vars.color.fg.onBrandSolid,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: 1,
});

export const title = style({
  margin: 0,
  fontSize: 24,
  fontWeight: 700,
  lineHeight: '32px',
  color: vars.color.fg.neutral,
  wordBreak: 'keep-all',
});

export const text = style({
  margin: 0,
  fontSize: 16,
  lineHeight: '24px',
  color: vars.color.fg.neutralMuted,
  wordBreak: 'keep-all',
});

export const strong = style({
  fontWeight: 700,
  color: vars.color.fg.neutral,
});
