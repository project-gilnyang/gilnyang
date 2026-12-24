// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 B 접수 완료 화면 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/ApplicationDoneView.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `99:149` · `103:2` 값. 노란색은 theme `bg.warningWeak` · `stroke.warningSolid`.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.dimension.x5,
  padding: `96px ${vars.spacingX.globalGutter} calc(84px + env(safe-area-inset-bottom, 0px))`,
  textAlign: 'center',
});

export const icon = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 112,
  height: 112,
  borderRadius: vars.radius.full,
  background: vars.color.bg.warningWeak,
  fontSize: 52,
  lineHeight: 1,
});

export const title = style({
  margin: 0,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '30px',
  color: vars.color.fg.neutral,
  wordBreak: 'keep-all',
});

export const text = style({
  margin: 0,
  fontSize: 16,
  lineHeight: '22px',
  color: vars.color.fg.neutralMuted,
  whiteSpace: 'pre-line',
});

export const summary = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
  width: '100%',
  margin: 0,
  padding: vars.dimension.x4,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
  textAlign: 'left',
});

export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x3,
});

export const rowTop = style({ alignItems: 'flex-start' });

export const rowLabel = style({
  flexShrink: 0,
  width: 96,
  margin: 0,
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const rowValue = style({
  flex: 1,
  minWidth: 0,
  margin: 0,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
});

export const regionLine = style({ display: 'block', lineHeight: '20px' });

export const slotLabel = style({
  fontSize: 12,
  color: vars.color.fg.neutralMuted,
  whiteSpace: 'pre',
});

export const statusBadge = style({
  padding: `${vars.dimension.x1} ${vars.dimension.x2_5}`,
  border: `1px solid ${vars.color.stroke.warningSolid}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.warningWeak,
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '18px',
  color: vars.color.fg.neutral,
});

export const note = style({
  margin: 0,
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
  whiteSpace: 'pre-line',
});
