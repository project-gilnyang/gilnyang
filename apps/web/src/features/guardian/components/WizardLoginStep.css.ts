// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 위저드 Step 0(로그인) 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/WizardLoginStep.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma Step 0 `722:758` 값. 소셜 버튼 모양은 A의 SocialLoginButton과 같게 맞췄어요
//    (features끼리 import 금지라 복사). 카카오 · 네이버 색은 theme `vars.color.external`.
// ══════════════════════════════════════════════════════════════
import { style, styleVariants } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const socialButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x2,
  width: '100%',
  height: vars.dimension.x13,
  borderRadius: vars.radius.r3,
  textDecoration: 'none',
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  transition: 'filter 150ms ease',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
    '&:active': { filter: 'brightness(0.85)' },
  },
});

export const provider = styleVariants({
  kakao: { background: vars.color.external.kakao, color: vars.color.fg.neutral },
  naver: { background: vars.color.external.naver, color: vars.color.fg.onBrandSolid },
});

/** 이동 중에는 다시 누를 수 없어요(두 번 누르면 서버 임시 쿠키가 덮어써져 로그인이 실패할 수 있음). */
export const redirecting = style({ opacity: 0.6, pointerEvents: 'none' });

export const terms = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
  textAlign: 'center',
});
