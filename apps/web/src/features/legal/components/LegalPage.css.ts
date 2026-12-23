// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/legal/components/LegalPage.css.ts
// 🔨 상태: Figma(MY24 · MY25) 미확인. 기존 theme 토큰으로 최소 스타일만 적용.
// 🔗 협력 및 연결 — LegalPage.tsx, packages/theme.
// 📚 근거 — 05 §3.1(색 토큰, 최소 12px, 새 색 금지), 07 전역 `word-break: keep-all`(reset에서 적용).
//
// ⚠️ 글자 크기 · 줄 높이 · 간격은 Figma 확인 전 임시값이다. 확인 후 맞춘다.
import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  overflowWrap: 'anywhere',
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
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: vars.spacingY.componentDefault,
});

export const sectionHeading = style({
  margin: 0,
  scrollMarginTop: vars.dimension.x4,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '26px',
});

export const subheading = style([sectionHeading, { fontSize: 16, lineHeight: '22px' }]);
export const emphasis = style({ fontWeight: 700 });

const bodyText = {
  margin: 0,
  color: vars.color.fg.neutral,
  fontSize: 14,
  lineHeight: '22px',
  whiteSpace: 'pre-wrap',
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
  paddingInlineStart: '1.9em',
  listStyleType: 'decimal',
});

export const listItem = style({
  minWidth: 0,
  paddingInlineStart: vars.dimension.x1,
});

globalStyle(`${listItem} > * + *`, { marginTop: vars.spacingY.betweenText });

// 목록 안의 표도 부모 폭을 넘지 않게 하고 긴 국외 이전 표는 이 영역에서만 스크롤해요.
export const tableScroll = style({
  minWidth: 0,
  maxWidth: '100%',
  overflowX: 'auto',
});

export const table = style({
  ...bodyText,
  width: '100%',
  borderCollapse: 'collapse',
  textAlign: 'left',
});

export const cell = style({
  minWidth: '9em',
  verticalAlign: 'top',
  textAlign: 'left',
  padding: vars.dimension.x3,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
});

export const columnHeading = style([
  cell,
  {
    backgroundColor: vars.color.bg.neutralWeak,
    fontWeight: 700,
  },
]);
