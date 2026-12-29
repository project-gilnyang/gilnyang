// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일 (프로필 수정 `MY5`~`MY6`)
// 📍 이 파일: apps/web/src/features/users/components/ProfileEditPage.css.ts
// 🔨 상태: 구현(2026-12-29) — Figma `MY5` 351:508 · `MY5-2` 360:590 · `MY6` 351:520 · `MY5-3` 402:617 값. 새 색 없음.
//    시안의 "normal" 줄 간격은 브라우저와 달라서 글자 크기별 줄 높이를 px로 고정했어요(18→22 · 16→19 · 13→16).
//    위·아래 간격은 시안의 절대 위치(머리말 56 아래 아바타 top 84 · 사진 글자 196 · 닉네임 글자 236 · 입력창 260 ·
//    안내 322 · 저장 392)를 그대로 만들도록 정했어요.
// 🔗 협력 및 연결 — ProfileEditPage.tsx · ProfileEditForm.tsx
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

const gutter = vars.spacingX.globalGutter;

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
});

/* ───────── 머리말 ───────── */

export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
});

export const backButton = style({
  position: 'absolute',
  left: 12,
  display: 'flex',
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const backIcon = style({ width: 28, height: 28 });

export const title = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '22px',
});

/* ───────── 폼 ───────── */

export const form = style({
  display: 'flex',
  flexDirection: 'column',
  padding: `28px ${gutter} 0`,
});

/** 사진 + `프로필 사진` 글자 (가운데 정렬) */
export const photoBlock = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
});

export const photoLabel = style({
  margin: '16px 0 0',
  fontSize: 13,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

export const nicknameLabel = style({
  margin: '24px 0 0',
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

// 닉네임이 거절됐을 때 입력창이 좌우로 흔들려요(어드민 로그인 `AdminLoginPage.css.ts`의 `shake`와 같은 값).
// 처음에는 크게 흔들고 점점 줄어들며 0.28초 안에 제자리로 돌아와요.
const shake = keyframes({
  '0%, 100%': { transform: 'translateX(0)' },
  '15%': { transform: 'translateX(-8px)' },
  '30%': { transform: 'translateX(7px)' },
  '45%': { transform: 'translateX(-5px)' },
  '60%': { transform: 'translateX(4px)' },
  '75%': { transform: 'translateX(-2px)' },
  '90%': { transform: 'translateX(1px)' },
});

// 입력창과 `4/10` 카운터를 함께 흔들려고 둘을 감싼 이 칸에 흔들림을 줘요.
// `invalid`가 true로 바뀌는 순간(빨간 표시가 켜지는 순간)마다 한 번 흔들려요.
export const inputWrap = recipe({
  base: {
    position: 'relative',
    marginTop: 8,
  },
  variants: {
    invalid: {
      // 움직임 줄이기 설정을 켠 사람에게는 흔들림을 쓰지 않아요.
      true: {
        '@media': {
          '(prefers-reduced-motion: no-preference)': { animation: `${shake} 0.28s ease-in-out` },
        },
      },
      false: {},
    },
  },
  defaultVariants: { invalid: false },
});

export const nicknameInput = recipe({
  base: {
    width: '100%',
    height: 52,
    boxSizing: 'border-box',
    // 오른쪽에는 `4/10` 카운터가 들어가는 자리를 비워 둬요.
    padding: `0 64px 0 ${vars.dimension.x4}`,
    border: `1px solid ${vars.color.stroke.neutralWeak}`,
    borderRadius: vars.radius.r3,
    background: vars.color.bg.layerDefault,
    fontSize: 16,
    fontWeight: 400,
    lineHeight: '19px',
    color: vars.color.fg.neutral,
    selectors: {
      '&::placeholder': { color: vars.color.fg.placeholder },
      '&:focus': { outline: 'none', borderColor: vars.color.bg.brandSolid },
    },
  },
  variants: {
    // 중복·금칙어(`MY6`)이거나 허용하지 않는 글자를 넣었을 때예요. 포커스 중에도 빨간 테두리를 유지해요.
    invalid: {
      true: {
        borderColor: vars.color.stroke.criticalSolid,
        selectors: { '&:focus': { borderColor: vars.color.stroke.criticalSolid } },
      },
      false: {},
    },
  },
  defaultVariants: { invalid: false },
});

export const counter = style({
  position: 'absolute',
  top: 0,
  right: 23,
  display: 'flex',
  alignItems: 'center',
  height: '100%',
  fontSize: 13,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
  pointerEvents: 'none',
});

export const helper = recipe({
  base: {
    margin: '10px 0 0',
    fontSize: 13,
    lineHeight: '16px',
    color: vars.color.fg.neutralMuted,
  },
  variants: {
    invalid: {
      true: { color: vars.color.fg.critical },
      false: {},
    },
  },
  defaultVariants: { invalid: false },
});

/** 안내 글자 아래 54px 떨어진 곳에 저장 버튼(시안 안내 322~338 → 버튼 392) */
export const saveWrap = style({ marginTop: 54 });

/* ───────── 불러오는 중 · 오류 ───────── */

export const skeletonBody = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: `28px ${gutter} 0`,
});

export const skeletonField = style({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'stretch',
  gap: 8,
  marginTop: 40,
});

export const errorWrap = style({ padding: `40px ${gutter} 0` });
