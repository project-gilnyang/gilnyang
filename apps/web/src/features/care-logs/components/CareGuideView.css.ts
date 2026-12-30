// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 집사 돌봄 탭 안내 스타일 (`㉔`)
// 📍 이 파일: apps/web/src/features/care-logs/components/CareGuideView.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `㉔` 96:115 값.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x6,
  padding: `${vars.dimension.x4} ${vars.spacingX.globalGutter}`,
});

export const heroCard = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
  padding: vars.dimension.x5,
  borderRadius: vars.radius.r4,
  background: vars.color.bg.positiveWeak,
});

export const heroTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
  whiteSpace: 'pre-line',
});

export const benefitList = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const benefit = style({
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
  whiteSpace: 'pre',
});

export const methods = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
});

export const methodsTitle = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

export const method = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2_5,
});

export const methodTitle = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

export const methodText = style({
  margin: 0,
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const divider = style({
  height: 1,
  margin: 0,
  border: 'none',
  background: vars.color.bg.neutralWeak,
});

export const footnote = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});
