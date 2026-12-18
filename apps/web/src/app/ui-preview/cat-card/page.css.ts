// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 개발 전용 CatCard 미리보기 스타일
// 📍 이 파일: apps/web/src/app/ui-preview/cat-card/page.css.ts
// 🔨 상태: 미리보기 화면 전용 vanilla-extract 스타일.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'grid',
  gap: vars.dimension.x6,
  width: 'min(100% - 32px, 1560px)',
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
  alignItems: 'flex-start',
  gap: vars.dimension.x6,
});

/** 카드 위 바깥 배지(28px)가 잘리지 않도록 여백을 둔다 */
export const cardSlot = style({
  display: 'grid',
  gap: vars.dimension.x2,
  paddingTop: 32,
});

export const label = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});

export const status = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
});

export const artLarge = style({
  width: 358,
  height: 260,
  borderRadius: vars.radius.r3,
  overflow: 'hidden',
});

export const artSmall = style({
  width: 160,
  height: 160,
  borderRadius: vars.radius.r2,
  overflow: 'hidden',
});

export const input = style({
  width: 120,
  height: 40,
  marginLeft: vars.dimension.x2,
  padding: `0 ${vars.dimension.x3}`,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r2,
  fontSize: 15,
});
