// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/suspended/components/SuspendedPage.css.ts
// 🔨 상태: 구현(2026-12-23) — Figma `㊽-2` `623:674`(430×932) 값을 flex 배치로 옮김
// 🔗 협력 및 연결 — SuspendedPage.tsx
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지)
//
// Figma는 모든 요소가 절대 좌표라서, 위 요소와의 간격으로 바꿔 적었어요.
//   Error Block(top 300, 높이 170): 이모지 원 96 → (16) 제목 24 → (16) 안내 18
//   Button/Logout(top 520, 높이 52): Error Block 끝(470)에서 50 아래
// 세로 위치는 top 300을 그대로 쓰지 않고 화면 가운데에 두었어요. 세 덩어리 높이 합이 272라
// 932 화면에서 가운데면 top 330이라, Figma(300)와 비슷해지도록 아래쪽 여백을 60px 줬어요.
// 이모지 원·제목·안내 스타일은 점검 화면(MaintenancePage.css.ts)과 같아요. 점검 화면이 develop에 합쳐지면 공통으로 뽑을 수 있어요(후속).
// ⚠️ 글자 크기·줄 높이는 토큰이 없어(vars.typography는 글꼴만 있어요) Figma 값을 숫자로 적었어요(AuthPage와 같은 방식).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const CONTENT_WIDTH = 320; // Figma 글자·버튼 너비

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100dvh',
  paddingInline: vars.spacingX.globalGutter,
  // 가운데보다 약간 위(Figma top 300에 가깝게)
  paddingBottom: 60,
  fontFamily: vars.typography.fontFamily,
  textAlign: 'center',
  wordBreak: 'keep-all',
});

// 정지 여부를 확인하는 동안은 화면을 숨겨요(자리는 그대로라 확인이 끝나면 깜빡임 없이 나타나요).
export const rootChecking = style([root, { visibility: 'hidden' }]);

// Figma EmojiCircle 96×96, 배경 #F3F4F5, 이모지 44px
export const emojiCircle = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 96,
  height: 96,
  borderRadius: '50%',
  backgroundColor: vars.color.bg.neutralWeak,
  fontSize: 44,
  lineHeight: 1,
});

// Figma 제목 20px Bold, 높이 24, 원과 16px 간격
export const title = style({
  width: '100%',
  maxWidth: CONTENT_WIDTH,
  margin: 0,
  marginTop: vars.dimension.x4,
  color: vars.color.fg.neutral,
  fontSize: 20,
  fontWeight: 700,
  lineHeight: '24px',
});

// Figma 안내 15px Regular, 높이 18, 제목과 16px 간격
export const description = style({
  width: '100%',
  maxWidth: CONTENT_WIDTH,
  margin: 0,
  marginTop: vars.dimension.x4,
  color: vars.color.fg.neutralMuted,
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '18px',
});

// Figma Button/Logout 320×52, Error Block과 50px 간격. 버튼 모양은 공통 Button(neutral · lg)이 맡아요.
export const action = style({
  width: '100%',
  maxWidth: CONTENT_WIDTH,
  marginTop: 50,
});

// 로그아웃 버튼 눌림 효과(사용자 요청, Figma에 없는 추가 스타일, 정책 미개정): 누르면 2px 내려가요.
// 로그인 화면 소셜 버튼(SocialLoginButton.css.ts)과 같은 값인데, 색이 어두워지는 효과는 빼고 내려가는 움직임만 써요.
// 모바일 전용 웹이라 hover 효과는 없어요. 색 변화는 공통 Button이 원래 갖고 있는 눌림 색을 그대로 써요.
const PRESS_OFFSET = '2px';

export const logoutButton = style({
  // 누를 때 iOS의 회색 깜빡임이 눌림 효과와 겹쳐 보이지 않게 해요.
  WebkitTapHighlightColor: 'transparent',
  selectors: {
    // `&&`는 공통 Button의 transition(색만 있음)보다 우선하게 해서, 내려가는 움직임에도 부드러운 전환을 줘요.
    '&&': { transition: 'transform 150ms ease, background-color 120ms ease, color 120ms ease' },
    // 로딩 중(비활성)에는 움직이지 않아요.
    '&&:not(:disabled):active': { transform: `translateY(${PRESS_OFFSET})` },
  },
  '@media': {
    // 움직임 줄이기 설정이면 내려가는 움직임 없이 색만 바뀌어요.
    '(prefers-reduced-motion: reduce)': {
      selectors: { '&&:not(:disabled):active': { transform: 'none' } },
    },
  },
});
