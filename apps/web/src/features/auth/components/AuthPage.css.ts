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
import { createVar, globalStyle, keyframes, style } from '@vanilla-extract/css';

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

// 뒤로 가기 버튼 눌림 효과(사용자 요청, 소셜 버튼과 같은 동작에서 색 변경만 뺌). 모바일 전용 웹이라 hover 효과는 없어요.
const BACK_PRESS_OFFSET = '2px';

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
  transition: 'transform 150ms ease',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
    // 눌렀을 때: 2px 내려가요.
    '&:active': { transform: `translateY(${BACK_PRESS_OFFSET})` },
  },
  '@media': {
    // 움직임 줄이기 설정이면 내려가는 움직임이 없어요.
    '(prefers-reduced-motion: reduce)': {
      transition: 'none',
      selectors: { '&:active': { transform: 'none' } },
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

// 로고를 누르면(터치·클릭) 위아래로 두 번 통통 튀어요(두 번째는 더 낮게). 사용자 요청, Figma에 없는 추가 스타일.
// 모바일 전용 웹이라 hover가 아니라 누를 때 재생해요(AuthPage.tsx가 누르면 logoBouncing 클래스를 붙였다가 끝나면 떼요).
const logoBounce = keyframes({
  '0%, 40%, 80%, 100%': { transform: 'translateY(0)' },
  '20%': { transform: 'translateY(-14px)' },
  '60%': { transform: 'translateY(-7px)' },
});

export const logo = style({
  // 제목 끝(165) ~ 로고 top 177 = 12
  marginTop: vars.dimension.x3,
  width: 164,
  height: 164,
  cursor: 'pointer',
  // 누를 때 iOS의 회색 깜빡임, 길게 눌렀을 때 이미지 메뉴·선택이 뜨지 않게 해요.
  WebkitTapHighlightColor: 'transparent',
  WebkitTouchCallout: 'none',
  userSelect: 'none',
});

export const logoBouncing = style({
  '@media': {
    // 움직임 줄이기 설정이면 튀지 않아요.
    '(prefers-reduced-motion: no-preference)': {
      animation: `${logoBounce} 1000ms ease-out`,
    },
  },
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

// 수호집사 버튼 누름 효과: 손가락(마우스)으로 누른 지점에서 브랜드 색이 동그랗게 번져 버튼을 채워요.
// 누른 위치는 AuthPage.tsx가 이 변수에 넣어 줘요(버튼 왼쪽 위 기준 px). 모바일 전용 웹이라 hover가 아니라 누를 때예요.
export const fillOriginX = createVar();
export const fillOriginY = createVar();
// 번지는 원의 반지름. 위치(X·Y)는 바로 바뀌고 반지름만 서서히 커지게 하려고 따로 등록해요(@property).
// clip-path 전체에 transition을 걸면 "이전 지점 → 새 지점"으로 원이 미끄러져서 엉뚱한 곳에서 번지는 것처럼 보여요.
const fillRadius = createVar({ syntax: '<length>', inherits: false, initialValue: '0px' });
const fillRadiusName = fillRadius.slice(4, -1); // `var(--이름)`에서 `--이름`만
// 가장 먼 모서리까지 닿는 반지름(버튼 가로 ≈398px, 세로 52px의 대각선 ≈401px)보다 넉넉하게
const FILL_RADIUS = '440px';
const FILL_DURATION = '450ms';

export const guardianButton = style({
  position: 'relative',
  overflow: 'hidden', // 번지는 색이 둥근 모서리 밖으로 나가지 않게
  vars: { [fillOriginX]: '50%', [fillOriginY]: '50%' },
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
  // 누를 때 iOS의 회색 깜빡임이 번지는 색 위에 겹쳐 보이지 않게 해요.
  WebkitTapHighlightColor: 'transparent',
  selectors: {
    // 번지는 색 칸: 평소엔 반지름 0이라 안 보여요.
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      background: vars.color.bg.brandSolid,
      clipPath: `circle(${fillRadius} at ${fillOriginX} ${fillOriginY})`,
    },
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
  },
});

// 누르는 동안 붙는 클래스예요. transition을 여기에만 두어서, 손가락을 떼거나 벗어나면(클래스가 빠지면)
// 서서히가 아니라 바로 원래대로 돌아가요(사용자 요청: 빠질 때는 효과 없음).
export const guardianFilling = style({
  color: vars.color.fg.onBrandSolid,
  transition: `color ${FILL_DURATION} ease`,
  selectors: {
    '&::before': {
      vars: { [fillRadius]: FILL_RADIUS },
      transition: `${fillRadiusName} ${FILL_DURATION} ease`,
    },
  },
  '@media': {
    // 움직임 줄이기 설정이면 번지는 움직임 없이 바로 바뀌어요.
    '(prefers-reduced-motion: reduce)': {
      transition: 'none',
      selectors: { '&::before': { transition: 'none' } },
    },
  },
});

// 글자는 번지는 색 칸(::before) 위에 보이도록 위로 올려요.
export const guardianLabel = style({
  position: 'relative',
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
