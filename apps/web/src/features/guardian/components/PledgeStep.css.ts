// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 연대 안내 단계 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/PledgeStep.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `㉕` 98:13 값. 테두리 #DCDEE3은 테마의 stroke.neutralWeak(흰 바탕에서 같은 색).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x5,
  margin: 0,
  padding: vars.dimension.x5,
  listStyle: 'none',
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
});

export const item = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1_5,
});

export const itemTitle = style({
  margin: 0,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
});

export const itemText = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});
