// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/maintenance/components/MaintenancePage.css.ts
// 🔨 상태: 구현(2026-12-23) — Figma `㊽-1` `620:674`(430×932) 값을 flex 배치로 옮김
// 🔗 협력 및 연결 — MaintenancePage.tsx
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지)
//
// Figma는 모든 요소가 절대 좌표라서, 위 요소와의 간격으로 바꿔 적었어요.
//   Error Block(top 300, 높이 188): 이모지 원 96 → (16) 제목 24 → (16) 안내 36
//   Maintenance Time(top 520, 높이 80): Error Block 끝(488)에서 32 아래
// 세로 위치는 top 300을 그대로 쓰지 않고 화면 가운데에 두었어요. 두 덩어리 높이 합이 300이라
// 932 화면에서 가운데면 top 316인데, Figma(300)와 비슷해지도록 아래쪽 여백을 32px 줬어요.
// ⚠️ 글자 크기·줄 높이는 토큰이 없어(vars.typography는 글꼴만 있어요) Figma 값을 숫자로 적었어요(AuthPage와 같은 방식).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const CONTENT_WIDTH = 320; // Figma 글자·상자 너비

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100dvh',
  paddingInline: vars.spacingX.globalGutter,
  // 가운데보다 약간 위(Figma top 300에 가깝게)
  paddingBottom: vars.dimension.x8,
  fontFamily: vars.typography.fontFamily,
  textAlign: 'center',
  wordBreak: 'keep-all',
});

// 점검 여부를 확인하는 동안은 화면을 숨겨요(자리는 그대로라 확인이 끝나면 깜빡임 없이 나타나요).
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

// Figma 안내 15px Regular, 두 줄 높이 36(줄 높이 18), 제목과 16px 간격
// 줄바꿈(\n)은 그대로 나눠 보여 줘요(기본 문구와 어드민이 줄을 나눠 쓴 문구 모두).
export const description = style({
  width: '100%',
  maxWidth: CONTENT_WIDTH,
  margin: 0,
  marginTop: vars.dimension.x4,
  color: vars.color.fg.neutralMuted,
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '18px',
  whiteSpace: 'pre-line',
});

// Figma Maintenance Time 320×80, 배경 #F7F8F9, 모서리 12, 안쪽 여백 16·20, 두 글자 사이 6, Error Block과 32 간격
export const timeBox = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6,
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: CONTENT_WIDTH,
  minHeight: 80,
  marginTop: vars.dimension.x8,
  padding: `${vars.dimension.x4} ${vars.dimension.x5}`,
  borderRadius: vars.radius.r3,
  backgroundColor: vars.color.bg.neutralMuted,
});

// Figma `점검 시간` 13px Medium, 높이 16
export const timeLabel = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '16px',
});

// Figma `12월 3일 (목) 02:00 ~ 05:00` 16px Bold, 높이 19
export const timeValue = style({
  margin: 0,
  color: vars.color.fg.neutral,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '19px',
});
