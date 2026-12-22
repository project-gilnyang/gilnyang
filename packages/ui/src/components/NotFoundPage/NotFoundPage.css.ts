// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: packages/ui/src/components/NotFoundPage/NotFoundPage.css.ts
// 🔨 상태: Figma(㉟) 미확인. 기존 theme 토큰으로 임시 스타일만 적용.
// 🔗 협력 및 연결 — NotFoundPage.tsx, packages/theme, Button.css
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지), 05 §3.3.
//
// ⚠️ 세로 위치(화면 가운데) · 이모지 크기 · 글자 크기 · 간격은 Figma 확인 전 임시값이다. 확인 후 맞춘다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  // 임시값: AppLayout 높이(100dvh) 안에서 세로 가운데
  minHeight: '100dvh',
  paddingBlock: vars.dimension.x12,
  paddingInline: vars.spacingX.globalGutter,
  textAlign: 'center',
  wordBreak: 'keep-all',
});

export const emoji = style({
  margin: 0,
  // 임시값
  fontSize: 48,
  lineHeight: '56px',
});

export const title = style({
  margin: 0,
  marginTop: vars.dimension.x3,
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  // 임시값: Modal 제목과 같은 크기
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '25px',
});

export const description = style({
  margin: 0,
  marginTop: vars.spacingY.betweenText,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  // 임시값: Modal 설명과 같은 크기
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '22px',
});

export const action = style({
  // 임시값: 설명 ~ 버튼 24px
  marginTop: vars.dimension.x6,
});

export const homeLink = style({
  textDecoration: 'none',
});
