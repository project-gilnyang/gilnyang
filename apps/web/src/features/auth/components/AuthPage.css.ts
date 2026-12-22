// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/auth/components/AuthPage.css.ts
// 🔨 상태: 구현(2026-12-22) — Figma ⓪ `73:2`(430×932) 값을 flex 배치로 옮김
// 🔗 협력 및 연결 — AuthPage.tsx
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지), 01 §4.1
//
// Figma는 모든 요소가 절대 좌표라서, 위 요소와의 간격(margin)으로 바꿔 적었어요. 간격 옆 주석이 Figma 위치 계산이에요.
// ⚠️ 글자 크기·줄 높이는 토큰이 없어(vars.typography는 글꼴만 있어요) Figma 값을 숫자로 적었어요(EmptyState와 같은 방식).
// ══════════════════════════════════════════════════════════════
import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  paddingInline: vars.spacingX.globalGutter,
  // 맨 아래 약관 안내 아래 여백: Figma 약관 글자 아래(904)~화면 끝(932) = 28px
  paddingBottom: vars.dimension.x7,
});

// 로그인 여부를 확인하는 동안은 화면을 숨겨요(자리는 그대로라 확인이 끝나면 깜빡임 없이 나타나요).
export const rootChecking = style([root, { visibility: 'hidden' }]);

// ── 맨 위 뒤로가기 줄 ─────────────────────────────────────────
export const header = style({
  // Figma 뒤로가기 버튼 top 14
  paddingTop: 14,
});

export const backButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.dimension.x9, // 36
  height: vars.dimension.x9,
  padding: 0,
  border: 0,
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
  },
});

export const backIcon = style({
  width: vars.dimension.x5, // 20
  height: vars.dimension.x5,
});

// ── 제목 · 로고 · 설명 ────────────────────────────────────────
export const hero = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  // 뒤로가기 줄 끝(50) ~ 첫 글자 top 107 = 57
  marginTop: 57,
});

export const eyebrow = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  fontSize: 16,
  fontWeight: 400,
  lineHeight: '22px',
});

export const title = style({
  // 첫 글자 끝(129) ~ 제목 top 135 = 6
  margin: 0,
  marginTop: vars.dimension.x1_5,
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '30px',
});

export const logo = style({
  // 제목 끝(165) ~ 로고 top 177 = 12
  marginTop: vars.dimension.x3,
  width: 164,
  height: 164,
});

export const wordmark = style({
  // 로고 끝(341) ~ 워드마크 top 329 = -12 (로고 아래쪽과 겹쳐요)
  position: 'relative',
  margin: 0,
  marginTop: -12,
  color: vars.color.fg.brand,
  fontFamily: vars.typography.brandFont,
  fontSize: 36,
  fontWeight: 400,
  lineHeight: '42px',
});

export const description = style({
  // 워드마크 끝(371) ~ 설명 top 400 = 29
  margin: 0,
  marginTop: 29,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  fontSize: 14,
  fontWeight: 400,
  lineHeight: '19px',
  textAlign: 'center',
  wordBreak: 'keep-all',
});

// ── 소셜 로그인 버튼 두 개 ────────────────────────────────────
export const socialButtons = style({
  display: 'flex',
  flexDirection: 'column',
  // 두 버튼 사이: 카카오 끝(532) ~ 네이버 top 544 = 12
  gap: vars.dimension.x3,
  // 설명 끝(438) ~ 카카오 top 480 = 42
  marginTop: 42,
});

// ── or 구분선 · 초대 코드 안내 · 수호집사 버튼 ────────────────
export const divider = style({
  display: 'flex',
  alignItems: 'center',
  // 네이버 끝(596) ~ or 글자 top 609 = 13
  marginTop: 13,
  // 선은 x 20~180, 250~410(버튼보다 양쪽 4px 안쪽), 글자와 선 사이 28
  paddingInline: vars.dimension.x1,
  gap: 28,
});

export const dividerLine = style({
  flex: 1,
  height: 1,
  background: vars.color.bg.neutralWeak,
});

export const dividerText = style({
  color: vars.color.fg.placeholder,
  fontFamily: vars.typography.fontFamily,
  fontSize: 13,
  fontWeight: 400,
  lineHeight: '18px',
});

export const guardianQuestion = style({
  // or 글자 끝(627) ~ 안내 top 638 = 11
  margin: 0,
  marginTop: 11,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  fontSize: 12,
  fontWeight: 400,
  lineHeight: '16px',
  textAlign: 'center',
});

export const guardianButton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  // 안내 끝(654) ~ 버튼 top 666 = 12
  marginTop: vars.dimension.x3,
  height: vars.dimension.x13,
  border: `1px solid ${vars.color.fg.brand}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.brandContrast,
  fontFamily: vars.typography.fontFamily,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  textDecoration: 'none',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
    '&:active': { background: vars.color.bg.brandWeak },
  },
});

// ── 맨 아래 약관 안내 ────────────────────────────────────────
export const terms = style({
  // 남는 공간을 위로 밀어 화면 맨 아래에 붙여요
  marginTop: 'auto',
  paddingTop: vars.dimension.x6,
  textAlign: 'center',
  selectors: {
    // 공용 TermsNotice(13px)를 Figma(12px)에 맞춰요. && 는 클래스를 두 번 적어 우선순위를 높이는 방법이에요.
    '&&': { fontSize: 12 },
  },
});

// 링크 색·굵기: 공용 TermsNotice는 링크가 진한 색인데 Figma는 본문과 같은 회색 + Medium이에요.
// vanilla-extract는 `& a` 같은 자식 선택자를 selectors에 못 쓰게 해서 globalStyle로 적어요(.terms a가 .link보다 우선).
globalStyle(`${terms} a`, {
  color: vars.color.fg.neutralMuted,
  fontWeight: 500,
});
