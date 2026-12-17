// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 UI 미리보기 스타일
// 📍 이 파일: apps/web/src/app/ui-preview/page.css.ts
// 🔨 상태: 미리보기 화면 전용 vanilla-extract 스타일.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'grid',
  gap: vars.dimension.x6,
  width: 'min(100% - 32px, 960px)',
  margin: '0 auto',
  paddingBlock: vars.dimension.x8,
  color: vars.color.fg.neutral,
});

export const section = style({
  display: 'grid',
  gap: vars.dimension.x3,
  padding: vars.dimension.x4,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
});

export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.dimension.x3,
});

export const modalActions = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.dimension.x3,
  width: '100%',
  maxWidth: '334px',
});

export const controls = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.dimension.x3,
});

export const status = style({
  minHeight: vars.dimension.x5,
  color: vars.color.fg.neutralMuted,
});

export const customClass = style({
  boxShadow: `0 0 0 3px ${vars.color.stroke.focusRing}`,
});

export const modalInputLabel = style({
  display: 'grid',
  gap: vars.dimension.x2,
  fontWeight: 700,
});

export const modalInput = style({
  minHeight: vars.dimension.x12,
  paddingInline: vars.dimension.x3,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  font: 'inherit',
});

export const longContent = style({
  display: 'grid',
  gap: vars.dimension.x3,
  color: vars.color.fg.neutralMuted,
  lineHeight: '22px',
});

export const longParagraph = style({ margin: 0 });

export const modalNote = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});
