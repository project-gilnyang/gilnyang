// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 등록 · 수정 폼 스타일
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotForm.css.ts
// 🔨 상태: 구현(2026-12-28)
// 📚 근거 — Figma ㊷ `178:274` · ㊸ `178:324` · ㊹ `178:383` · ㊹-1 `180:303`
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
});

export const closeButton = style({
  position: 'absolute',
  left: vars.spacingX.globalGutter,
  display: 'flex',
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const closeIcon = style({ width: 24, height: 24 });

export const title = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});

export const form = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.dimension.x6,
  padding: `${vars.dimension.x5} ${vars.spacingX.globalGutter} ${vars.dimension.x6}`,
});

export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
});

export const label = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  color: vars.color.fg.neutral,
});

export const description = style({
  margin: 0,
  fontSize: 13,
  color: vars.color.fg.neutralMuted,
});

const field = {
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
  selectors: {
    '&:focus-within': { borderColor: vars.color.bg.brandSolid },
  },
};

export const aliasField = style({
  ...field,
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  padding: '12px 16px',
});

export const memoField = style({
  ...field,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
  padding: '14px 16px 12px',
});

const input = {
  width: '100%',
  padding: 0,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  color: vars.color.fg.neutral,
  // 16px보다 작으면 iOS Safari가 입력할 때 화면을 확대해요.
  fontSize: 16,
  selectors: {
    '&::placeholder': { color: vars.color.fg.placeholder },
  },
};

export const aliasInput = style({ ...input, minWidth: 0 });

export const memoInput = style({ ...input, minHeight: 56, resize: 'none' });

export const counter = style({
  flexShrink: 0,
  fontSize: 12,
  textAlign: 'right',
  color: vars.color.fg.placeholder,
});

export const map = style({
  width: '100%',
  height: 160,
  borderRadius: vars.radius.r4,
  overflow: 'hidden',
});

export const emptyMap = style([
  map,
  {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    background: vars.color.bg.neutralWeak,
    cursor: 'pointer',
  },
]);

export const emptyHint = style({
  padding: '8px 12px',
  borderRadius: vars.radius.r4,
  background: 'rgba(26, 28, 32, 0.72)',
  color: vars.color.fg.onBrandSolid,
  fontSize: 13,
  fontWeight: 500,
});

export const address = style({
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  margin: 0,
  fontSize: 14,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
});

export const addressEmpty = style([address, { color: vars.color.fg.placeholder }]);

export const addressIcon = style({
  flexShrink: 0,
  width: 18,
  height: 18,
  color: vars.color.fg.neutralMuted,
});

export const footer = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  marginTop: 'auto',
});

export const footerHint = style({
  margin: 0,
  fontSize: 13,
  textAlign: 'center',
  color: vars.color.fg.neutralMuted,
});

export const pickerOverlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 50,
  background: vars.color.bg.layerDefault,
});

/** ㊹-1 위치 잠금 */
export const lockedMap = style([map, { opacity: 0.45, pointerEvents: 'none' }]);

export const lockedAddress = style([address, { opacity: 0.6 }]);
