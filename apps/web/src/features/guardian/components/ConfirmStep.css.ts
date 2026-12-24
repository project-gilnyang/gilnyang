// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 위저드 Step 4(최종 확인) 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/ConfirmStep.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma Step 4 `79:72` 값.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const summary = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
  margin: 0,
  padding: vars.dimension.x4,
  listStyle: 'none',
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
  lineHeight: '18px',
});

export const row = style({ display: 'flex', minWidth: 0 });

export const rowLabel = style({ flexShrink: 0, whiteSpace: 'pre' });

/** 닉네임이 길면 말줄임(최대 267px) */
export const nickname = style({
  maxWidth: 267,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
