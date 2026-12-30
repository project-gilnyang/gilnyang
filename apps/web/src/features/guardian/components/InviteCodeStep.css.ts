// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 초대 코드 단계 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/InviteCodeStep.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `㉘` 98:75 · `㉙` 98:96 · `㉚` 98:117 값.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
});

/** 코드 입력 칸 (높이 52). 성공하면 회색 바탕, 실패하면 빨간 2px 테두리 */
export const input = recipe({
  base: {
    width: '100%',
    height: 52,
    padding: `0 ${vars.dimension.x4}`,
    borderRadius: vars.radius.r3,
    outline: 'none',
    color: vars.color.fg.neutral,
    fontSize: 16,
    fontWeight: 700,
    lineHeight: '22px',
    background: vars.color.bg.layerDefault,
    selectors: {
      '&::placeholder': { color: vars.color.fg.placeholder, fontWeight: 400 },
    },
  },
  variants: {
    state: {
      idle: {
        border: `1px solid ${vars.color.stroke.neutralWeak}`,
        selectors: { '&:focus': { borderColor: vars.color.fg.neutral } },
      },
      error: { border: `2px solid ${vars.color.fg.critical}`, paddingInline: 15 },
      success: {
        border: `1px solid ${vars.color.stroke.neutralWeak}`,
        background: vars.color.bg.neutralWeak,
      },
    },
  },
});

export const helper = recipe({
  base: { margin: 0, fontSize: 12, lineHeight: '16px' },
  variants: {
    tone: {
      muted: { color: vars.color.fg.neutralMuted },
      error: { color: vars.color.fg.critical },
      success: { color: vars.color.fg.positiveContrast, fontWeight: 700 },
    },
  },
});

export const issuerCard = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1_5,
  padding: `${vars.dimension.x3_5} ${vars.dimension.x4}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.positiveWeak,
});

export const issuerRow = style({
  display: 'flex',
  minWidth: 0,
  margin: 0,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '19px',
  color: vars.color.fg.positiveContrast,
});

/** 닉네임이 길면 말줄임(최대 224px) */
export const issuerName = style({
  maxWidth: 224,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const issuerSuffix = style({ flexShrink: 0, whiteSpace: 'pre' });

export const issuerText = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});
