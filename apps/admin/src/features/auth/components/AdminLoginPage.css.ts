// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일
// 📍 이 파일: apps/admin/src/features/auth/components/AdminLoginPage.css.ts
// 🔨 상태: 구현(2026-12-23) — Figma `A1 로그인` 644:686(1440×900) 값을 flex 배치로 옮김
// 🔗 협력 및 연결 — AdminLoginPage.tsx
// 📚 근거 — 05 §3.1(색 토큰, 새 색 금지)
//
// Figma는 모든 요소가 절대 좌표라서 가운데 정렬(flex)과 간격(gap)으로 바꿔 적었어요.
// 카드 위치 top 244 = (900 − 카드 높이 412) / 2, left 500 = (1440 − 440) / 2 라서 화면 한가운데예요.
// ⚠️ 글자 크기·줄 높이는 토큰이 없어(vars.typography는 글꼴만 있어요) Figma 값을 숫자로 적었어요(web 로그인 화면과 같은 방식).
//
// 색 대응: 배경 #F7F8F9 = bg.neutralMuted, 카드 테두리 #EEEFF1 = bg.neutralWeakPressed(테두리용 토큰이 같은 값이 아니라 정확히 같은 값의 토큰을 썼어요),
//          입력 테두리 #DCDEE3 = stroke.neutralWeak(흰 바탕 위에서 계산하면 정확히 #DCDEE3), 칩 #FFF2EC/#E14D00 = bg.brandWeak/fg.brandContrast
//          입력칸 포커스 테두리·글로우 = stroke.focusRing(#5E98FE, 사용자 결정 2026-12-24 — 시안에는 포커스 상태가 없어요), 오류 = stroke.criticalSolid
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100dvh',
  padding: vars.dimension.x4, // 좁은 창에서 카드가 화면 끝에 붙지 않게 하는 여유예요(시안에는 없어요)
  background: vars.color.bg.neutralMuted,
});

// 로그인 여부를 확인하는 동안은 화면을 숨겨요(자리는 그대로라 확인이 끝나면 깜빡임 없이 나타나요).
export const rootChecking = style([root, { visibility: 'hidden' }]);

export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x6, // 24
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: 440,
  padding: vars.dimension.x10, // 40
  background: vars.color.bg.layerDefault,
  border: `1px solid ${vars.color.bg.neutralWeakPressed}`,
  borderRadius: vars.radius.r5, // 20
});

// ── 머리: 로고 + 칩, 안내 문구 ───────────────────────────────
export const head = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2, // 8
});

export const logoRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2, // 8
});

export const logo = style({
  margin: 0,
  fontSize: 28,
  fontWeight: 700,
  lineHeight: 'normal',
  color: vars.color.fg.neutral,
});

// 상태 칩(어드민): 높이 24 = 글자 13 + 위아래 4씩 + 줄 높이
export const chip = style({
  display: 'inline-flex',
  alignItems: 'center',
  padding: `${vars.dimension.x1} ${vars.dimension.x2_5}`, // 4px 10px
  borderRadius: vars.radius.full,
  background: vars.color.bg.brandWeak,
  color: vars.color.fg.brandContrast,
  fontSize: 13,
  fontWeight: 700,
  lineHeight: '16px',
});

export const description = style({
  margin: 0,
  fontSize: 15,
  lineHeight: 'normal',
  color: vars.color.fg.neutralMuted,
});

// ── 폼 ──────────────────────────────────────────────────────
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x6, // 24: 필드와 필드, 필드와 버튼 사이가 모두 24예요(시안과 같아요)
});

export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2, // 8: 라벨과 입력창
});

export const label = style({
  fontSize: 14,
  fontWeight: 700,
  lineHeight: 'normal',
  color: vars.color.fg.neutral,
});

// 로그인에 실패했을 때 입력칸이 좌우로 흔들려요(비밀번호가 틀렸다는 걸 눈에 띄게 알려 줘요).
// 처음에는 크게 흔들고 점점 줄어들며 0.28초 안에 제자리로 돌아와요(처음 만들 때는 0.4초였는데 더 빠르게 바꿨어요).
const shake = keyframes({
  '0%, 100%': { transform: 'translateX(0)' },
  '15%': { transform: 'translateX(-8px)' },
  '30%': { transform: 'translateX(7px)' },
  '45%': { transform: 'translateX(-5px)' },
  '60%': { transform: 'translateX(4px)' },
  '75%': { transform: 'translateX(-2px)' },
  '90%': { transform: 'translateX(1px)' },
});

// 입력칸 둘레에 번지는 빛이에요: 퍼짐 8px·확장 2px, 같은 색의 35%.
const glow = (color: string) => `0 0 15px 2px color-mix(in srgb, ${color} 35%, transparent)`;

export const input = style({
  boxSizing: 'border-box',
  width: '100%',
  height: vars.dimension.x12, // 48
  padding: `0 ${vars.dimension.x3_5}`, // 좌우 14
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  // 평소에도 그림자 2개(1px 링 + 번지는 빛)를 투명하게 깔아 두어야 포커스 때 "없음 → 있음"이 아니라 부드럽게 켜져요.
  // 그림자 개수가 같아야 브라우저가 중간 값을 계산해서 전환해 줘요.
  boxShadow: '0 0 0 1px transparent, 0 0 0 0 transparent',
  borderRadius: vars.radius.r2_5, // 10
  background: vars.color.bg.layerDefault,
  fontFamily: 'inherit',
  fontSize: 15,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
  selectors: {
    '&::placeholder': { color: vars.color.fg.placeholder },
    // 키보드로 이동했는지와 상관없이 입력 중임이 보이게 테두리를 파란색(focusRing)으로 바꾸고, 같은 색이 번지는 빛(글로우)을 더해요.
    // 빛은 같은 색의 35% 투명도예요(`color-mix`, 새 색 없이 토큰 하나로 만들어요).
    '&:focus': {
      outline: 'none',
      borderColor: vars.color.stroke.focusRing,
      boxShadow: `0 0 0 1px ${vars.color.stroke.focusRing}, ${glow(vars.color.stroke.focusRing)}`,
    },
    '&[aria-invalid="true"]': { borderColor: vars.color.stroke.criticalSolid },
    '&[aria-invalid="true"]:focus': {
      borderColor: vars.color.stroke.criticalSolid,
      boxShadow: `0 0 0 1px ${vars.color.stroke.criticalSolid}, ${glow(vars.color.stroke.criticalSolid)}`,
    },
  },
  // 움직임 줄이기 설정을 켠 사람에게는 전환과 흔들림을 모두 쓰지 않아요.
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
      selectors: {
        // aria-invalid가 true로 바뀌는 순간(오류 문구가 뜨는 순간)마다 한 번 흔들려요.
        '&[aria-invalid="true"]': { animation: `${shake} 0.28s ease-in-out` },
      },
    },
  },
});

// 로그인 실패·요청 제한 문구(시안에 없는 상태라 비밀번호 칸 아래에 두었어요, 사용자 결정).
export const errorMessage = style({
  margin: 0,
  fontSize: 14,
  lineHeight: '20px',
  color: vars.color.fg.critical,
});
