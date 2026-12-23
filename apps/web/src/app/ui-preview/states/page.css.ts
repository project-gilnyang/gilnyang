// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 상태 화면 미리보기 스타일
// 📍 이 파일: apps/web/src/app/ui-preview/states/page.css.ts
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

export const heading = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
});

export const note = style({
  margin: 0,
  fontSize: 13,
  color: vars.color.fg.neutralMuted,
});

export const field = style({
  display: 'grid',
  gap: vars.dimension.x1,
});

export const fieldHeader = style({
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: 14,
});

export const input = style({
  width: '100%',
  padding: vars.dimension.x3,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r2,
  font: 'inherit',
});

export const debug = style({
  margin: 0,
  fontSize: 12,
  color: vars.color.fg.neutralSubtle,
  fontFamily: 'monospace',
  whiteSpace: 'pre-wrap',
});

export const frame = style({
  maxWidth: 440,
  border: `1px dashed ${vars.color.stroke.neutralMuted}`,
});

/** NotFoundPage의 100dvh를 미리보기 상자 안에서 줄인다 */
export const notFoundInFrame = style({
  minHeight: 480,
});

export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.dimension.x3,
  alignItems: 'center',
});

export const samples = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(108px, 1fr))',
  gap: vars.dimension.x3,
});

export const sample = style([
  note,
  {
    display: 'grid',
    gridTemplateRows: '80px auto',
    placeItems: 'center',
    gap: vars.dimension.x2,
  },
]);

export const thumbnail = style({ width: 80, height: 80, borderRadius: vars.radius.r3 });
export const avatar = style({
  width: vars.dimension.x16,
  height: vars.dimension.x16,
  borderRadius: vars.radius.full,
});
export const decoration = style({
  width: vars.dimension.x8,
  height: vars.dimension.x8,
  borderRadius: vars.radius.r2,
});

export const imageFrame = style({
  width: 'min(100%, 192px)',
  aspectRatio: '1',
  borderRadius: vars.radius.r4,
  overflow: 'hidden',
});

export const list = style({
  display: 'grid',
  gap: vars.dimension.x4,
  width: '100%',
  maxWidth: 398,
});

export const profile = style({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  gap: vars.dimension.x3,
});

export const filters = style([row, { justifyContent: 'space-between' }]);

export const cards = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.dimension.x3,
});

export const card = style({ aspectRatio: '193 / 265' });
