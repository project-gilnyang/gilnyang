// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: packages/ui/src/components/EmptyState/EmptyState.css.ts
// 🔨 상태: Figma 미확인. 기존 theme 토큰과 Modal 제목 · 설명 크기로 임시 스타일만 적용.
// 🔗 협력 및 연결 — EmptyState.tsx, packages/theme, ErrorState.css.ts(같은 모양)
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지), 05 §3.3.
//
// ⚠️ 글자 크기 · 굵기 · 줄 높이 · 위아래 여백 · 간격은 Figma 확인 전 임시값이다. 확인 후 맞춘다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  // 임시값: 위아래 48px
  paddingBlock: vars.dimension.x12,
  paddingInline: vars.spacingX.globalGutter,
  textAlign: 'center',
  wordBreak: 'keep-all',
});

export const title = style({
  margin: 0,
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  // 임시값: Modal 설명과 같은 크기, 굵게
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
});

export const description = style({
  margin: 0,
  marginTop: vars.spacingY.betweenText,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  // 임시값
  fontSize: 14,
  fontWeight: 400,
  lineHeight: '20px',
});

export const action = style({
  // 임시값: 설명 ~ 동작 20px
  marginTop: vars.dimension.x5,
});
