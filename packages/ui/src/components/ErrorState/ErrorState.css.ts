// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: packages/ui/src/components/ErrorState/ErrorState.css.ts
// 🔨 상태: Figma(㊽) 미확인. 기존 theme 토큰으로 EmptyState와 같은 임시 스타일만 적용.
// 🔗 협력 및 연결 — ErrorState.tsx, packages/theme, EmptyState.css.ts
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지), 05 §3.3.
//
// ⚠️ 글자 크기 · 굵기 · 위아래 여백 · 버튼 간격은 Figma 확인 전 임시값이다. 확인 후 맞춘다.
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
  // 임시값
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
});

export const action = style({
  // 임시값: 제목 ~ 버튼 20px
  marginTop: vars.dimension.x5,
});
