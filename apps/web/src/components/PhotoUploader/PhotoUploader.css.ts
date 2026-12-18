// ══════════════════════════════════════════════════════════════
// 👤 담당: B — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/components/PhotoUploader/PhotoUploader.css.ts
// 🔨 상태: Figma `311:428`(밥자리) · `309:477`(승급 B 증빙) 기준. 색은 theme 토큰만 사용.
// 🔗 협력 및 연결 — PhotoUploader.tsx, packages/theme.
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const TILE = 80;

export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.dimension.x2,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** 카메라 + 장수 타일 */
export const addTile = style({
  appearance: 'none',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x1,
  width: TILE,
  height: TILE,
  flexShrink: 0,
  padding: 0,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { cursor: 'default' },
    '&:focus-visible': { outline: `2px solid ${vars.color.stroke.focusRing}`, outlineOffset: 2 },
  },
});

export const cameraIcon = style({
  width: 24,
  height: 24,
  color: vars.color.fg.neutralSubtle,
});

export const count = style({
  fontFamily: vars.typography.fontFamily,
  fontSize: 12,
  fontWeight: 400,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

export const hiddenInput = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});

/** 사진 · 업로드 중 타일 */
export const thumb = style({
  position: 'relative',
  width: TILE,
  height: TILE,
  flexShrink: 0,
  overflow: 'hidden',
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralWeak,
});

export const thumbImage = style({
  objectFit: 'cover',
});

export const removeButton = style({
  appearance: 'none',
  position: 'absolute',
  top: 4,
  right: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 22,
  height: 22,
  padding: 0,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.full,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.stroke.focusRing}`, outlineOffset: 1 },
  },
});

export const removeIcon = style({
  width: 12,
  height: 12,
});

/** 첫 장 `대표` 표시 (밥자리) */
export const representative = style({
  position: 'absolute',
  left: 4,
  bottom: 4,
  padding: '2px 6px',
  borderRadius: vars.radius.r1_5,
  background: vars.color.bg.overlay,
  color: vars.color.fg.onNeutralSolid,
  fontFamily: vars.typography.fontFamily,
  fontSize: 12,
  fontWeight: 700,
  lineHeight: '16px',
});

const spin = keyframes({
  to: { transform: 'rotate(360deg)' },
});

export const spinner = style({
  position: 'absolute',
  top: 28,
  left: 28,
  width: 24,
  height: 24,
  display: 'flex',
  alignItems: 'flex-end',
  animation: `${spin} 800ms linear infinite`,
  '@media': {
    '(prefers-reduced-motion: reduce)': { animation: 'none' },
  },
});
