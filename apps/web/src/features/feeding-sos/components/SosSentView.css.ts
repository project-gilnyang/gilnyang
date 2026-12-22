// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 발송 완료 화면 스타일 (Figma `⑮` 86:2)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosSentView.css.ts
// 🔨 상태: 구현(2026-12-22) — 그림의 원 두 개(연분홍 96 · 초록 32)는 Figma의 원 SVG 대신 테마 색 CSS 원으로 그려요.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.dimension.x5,
  minHeight: '100dvh',
  padding: `150px ${vars.spacingX.globalGutter} calc(84px + env(safe-area-inset-bottom, 0px))`,
  background: vars.color.bg.layerDefault,
});

/** 104 × 104 그림 상자: 왼쪽 위 96 원 + 오른쪽 아래 32 체크 원 */
export const illustration = style({
  position: 'relative',
  flexShrink: 0,
  width: 104,
  height: 104,
});

export const sirenCircle = style({
  position: 'absolute',
  top: 4,
  left: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 96,
  height: 96,
  borderRadius: vars.radius.full,
  background: vars.color.bg.criticalWeak,
  fontSize: 46,
  lineHeight: 1,
});

export const checkCircle = style({
  position: 'absolute',
  top: 70,
  left: 72,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  border: `3px solid ${vars.color.bg.layerDefault}`,
  borderRadius: vars.radius.full,
  background: vars.color.bg.positiveSolid,
  fontSize: 16,
  fontWeight: 700,
  color: vars.color.fg.onBrandSolid,
});

export const title = style({
  margin: 0,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '30px',
  color: vars.color.fg.neutral,
});

export const description = style({
  margin: 0,
  fontSize: 14,
  lineHeight: '19px',
  textAlign: 'center',
  whiteSpace: 'pre-line',
  color: vars.color.fg.neutralMuted,
});

export const infoBox = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
  width: '100%',
  margin: 0,
  padding: vars.dimension.x4,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
});

export const infoRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.dimension.x3,
});

export const infoLabel = style({
  flexShrink: 0,
  width: 76,
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const infoValue = style({
  flex: 1,
  minWidth: 0,
  margin: 0,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '19px',
  wordBreak: 'break-word',
  color: vars.color.fg.neutral,
});

export const footnote = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  textAlign: 'center',
  color: vars.color.fg.neutralMuted,
});
