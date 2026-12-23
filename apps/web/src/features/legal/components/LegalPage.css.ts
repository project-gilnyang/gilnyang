// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/legal/components/LegalPage.css.ts
// 🔨 상태: Figma(MY24 · MY25) 미확인. 기존 theme 토큰으로 최소 스타일만 적용.
// 🔗 협력 및 연결 — LegalPage.tsx, packages/theme.
// 📚 근거 — 05 §3.1(색 토큰, 최소 12px, 새 색 금지), 07 전역 `word-break: keep-all`(reset에서 적용).
//
// ⚠️ 글자 크기 · 줄 높이 · 간격은 Figma 확인 전 임시값이다. 확인 후 맞춘다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'grid',
  alignContent: 'start',
  gap: vars.dimension.x8,
  paddingInline: vars.spacingX.globalGutter,
  paddingTop: vars.spacingY.navToTitle,
  paddingBottom: vars.spacingY.screenBottom,
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
});

export const header = style({
  display: 'grid',
  gap: vars.dimension.x2,
});

export const title = style({
  margin: 0,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '30px',
});

export const effectiveDate = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
  lineHeight: '18px',
});

export const section = style({
  display: 'grid',
  gap: vars.spacingY.componentDefault,
  // 앵커로 이동할 때 제목이 화면 맨 위에 붙지 않게 한다.
  scrollMarginTop: vars.dimension.x4,
});

export const sectionHeading = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
});

const bodyText = {
  margin: 0,
  color: vars.color.fg.neutral,
  fontSize: 14,
  lineHeight: '22px',
} as const;

export const paragraph = style(bodyText);

export const unorderedList = style({
  ...bodyText,
  display: 'grid',
  gap: vars.spacingY.betweenText,
  paddingInlineStart: vars.dimension.x5,
  listStyleType: 'disc',
});

export const orderedList = style({
  ...bodyText,
  display: 'grid',
  gap: vars.spacingY.betweenText,
  paddingInlineStart: vars.dimension.x5,
  listStyleType: 'decimal',
});

export const listItem = style({
  paddingInlineStart: vars.dimension.x1,
});
