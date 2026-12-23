// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 메모 시트 스타일 (Figma 592:816 · 592:1020)
// 📍 이 파일: apps/web/src/features/care-logs/components/CareMemoSheet.css.ts
// 🔨 상태: 구현(2026-12-22)
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const editor = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
});

export const textarea = style({
  width: '100%',
  height: 160,
  padding: vars.dimension.x4,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  fontFamily: 'inherit',
  fontSize: 15,
  lineHeight: 1.5,
  color: vars.color.fg.neutral,
  resize: 'none',
  '::placeholder': { color: vars.color.fg.placeholder },
  selectors: {
    // textarea는 마우스로 눌러도 :focus-visible이 돼서 전역 파란 outline이 테두리 밖에 한 겹 더 생겨요.
    // 대신 테두리를 진하게(Figma 입력 중 색) 바꿔 포커스를 보여 줘요.
    '&:focus-visible': {
      outline: 'none',
      borderColor: vars.color.stroke.neutralContrast,
    },
  },
});

export const counter = style({
  margin: 0,
  alignSelf: 'flex-end',
  fontSize: 12,
  color: vars.color.fg.neutralSubtle,
});

export const note = style({
  margin: `${vars.dimension.x2} 0`,
  fontSize: 13,
  color: vars.color.fg.neutralMuted,
});

export const readonlyBox = style({
  margin: 0,
  padding: vars.dimension.x4,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
  fontSize: 15,
  lineHeight: 1.5,
  color: vars.color.fg.neutral,
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
});
