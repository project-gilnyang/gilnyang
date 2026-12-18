// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 개발 전용 LocationPicker 미리보기 스타일
// 📍 이 파일: apps/web/src/app/ui-preview/location-picker/page.css.ts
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

export const status = style({
  color: vars.color.fg.neutralMuted,
});

export const note = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});

// 휴대폰 화면 비율. LocationPicker는 부모 높이를 채운다.
export const phone = style({
  width: 390,
  maxWidth: '100%',
  height: 760,
  borderRadius: vars.radius.r3,
  overflow: 'hidden',
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
});
