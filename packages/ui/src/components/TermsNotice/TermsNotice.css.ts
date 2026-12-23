// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: packages/ui/src/components/TermsNotice/TermsNotice.css.ts
// 🔨 상태: Figma(⓪ 하단 · Step 0) 미확인. 기존 theme 토큰으로 최소 스타일만 적용.
// 🔗 협력 및 연결 — TermsNotice.tsx, packages/theme.
// 📚 근거 — 05 §3.1(색 토큰, 최소 12px, 새 색 금지), 05 §6.6.
//
// ⚠️ 글자 크기 · 줄 높이 · 색은 Figma 확인 전 임시값이다. 확인 후 맞춘다.
// 링크는 색에만 의존하지 않도록 항상 밑줄을 보인다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  fontSize: 13,
  fontWeight: 400,
  lineHeight: '18px',
  wordBreak: 'keep-all',
});

export const link = style({
  color: vars.color.fg.neutral,
  textDecorationLine: 'underline',
  textUnderlineOffset: 2,
  borderRadius: vars.radius.r0_5,
  selectors: {
    // 전역 :focus-visible(reset)과 같은 모양을 링크에도 명시해 키보드 초점을 보장한다.
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
  },
});
