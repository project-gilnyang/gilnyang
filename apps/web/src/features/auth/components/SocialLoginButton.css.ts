// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/auth/components/SocialLoginButton.css.ts
// 🔨 상태: 구현(2026-12-22) — Figma ⓪ `73:2`의 카카오 `73:8` · 네이버 `73:10` 버튼 값
// 🔗 협력 및 연결 — SocialLoginButton.tsx
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지: 카카오·네이버 색은 `vars.color.external`)
// ══════════════════════════════════════════════════════════════
import { style, styleVariants } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

// 눌렀을 때 내려가는 거리예요.
const PRESS_OFFSET = '2px';

// 공통 모양: 높이 52 · 모서리 12 · 글자 16 Bold(줄 높이 22), 가운데 정렬
export const base = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x2,
  width: '100%',
  height: vars.dimension.x13,
  borderRadius: vars.radius.r3,
  textDecoration: 'none',
  fontFamily: vars.typography.fontFamily,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  cursor: 'pointer',
  // 누를 때 iOS의 회색 깜빡임이 눌림 효과와 겹쳐 보이지 않게 해요.
  WebkitTapHighlightColor: 'transparent',
  transition: 'transform 150ms ease, filter 150ms ease',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
    // 눌렀을 때: 색이 어두워지고 2px 내려가요(모바일 전용 웹이라 hover 효과는 없어요).
    '&:active': {
      filter: 'brightness(0.85)',
      transform: `translateY(${PRESS_OFFSET})`,
    },
  },
  '@media': {
    // 움직임 줄이기 설정이면 내려가는 움직임 없이 색만 바뀌어요.
    '(prefers-reduced-motion: reduce)': {
      transition: 'filter 150ms ease',
      selectors: { '&:active': { transform: 'none' } },
    },
  },
});

export const provider = styleVariants({
  kakao: {
    background: vars.color.external.kakao,
    color: vars.color.fg.neutral,
  },
  naver: {
    background: vars.color.external.naver,
    color: vars.color.fg.onBrandSolid,
  },
});

// 이동 중에는 다시 누를 수 없어요(useSocialLoginStart)
export const disabled = style({
  opacity: 0.6,
  pointerEvents: 'none',
});
