// ══════════════════════════════════════════════════════════════
// 👤 담당: B — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/components/PhotoUploader/ProfilePhotoUploader.css.ts
// 🔨 상태: Figma `MY5`(360:590) · `MY5-1`(352:587) 기준. 업로드 중 표시는 시안에 없어 격자형 스피너를 따랐다.
// 🔗 협력 및 연결 — ProfilePhotoUploader.tsx, packages/theme.
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const AVATAR = 96;
const BADGE = 32;

export const root = style({
  position: 'relative',
  width: AVATAR,
  height: AVATAR,
});

export const avatarButton = style({
  appearance: 'none',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: AVATAR,
  height: AVATAR,
  padding: 0,
  border: 0,
  borderRadius: vars.radius.full,
  overflow: 'hidden',
  background: vars.color.bg.brandWeak,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { cursor: 'default' },
    '&:focus-visible': { outline: `2px solid ${vars.color.stroke.focusRing}`, outlineOffset: 2 },
  },
});

/** 기본 이미지 🐱 */
export const defaultEmoji = style({
  fontSize: 44,
  lineHeight: 1,
});

/** 원형 가운데 채우기, 자르기 없음(01 §6.4) */
export const photo = style({
  objectFit: 'cover',
  objectPosition: 'center',
});

export const uploadingOverlay = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  // 격자형 업로드 타일과 같은 회색을 85%로 깔아 뒤 사진은 살짝 비치고 스피너는 또렷하게 보이게 한다.
  background: `color-mix(in srgb, ${vars.color.bg.neutralWeak} 85%, transparent)`,
});

const spin = keyframes({
  to: { transform: 'rotate(360deg)' },
});

export const spinner = style({
  display: 'flex',
  alignItems: 'flex-end',
  width: 24,
  height: 24,
  animation: `${spin} 800ms linear infinite`,
  '@media': {
    '(prefers-reduced-motion: reduce)': { animation: 'none' },
  },
});

/** 오른쪽 아래 카메라 배지 (아바타 기준 68px, 68px) */
export const badge = style({
  position: 'absolute',
  left: AVATAR - 28,
  top: AVATAR - 28,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: BADGE,
  height: BADGE,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.full,
  background: vars.color.bg.layerDefault,
  pointerEvents: 'none',
});

export const badgeIcon = style({
  width: 20,
  height: 20,
  color: vars.color.fg.neutral,
});

export const hiddenInput = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});

/** 시트 `MY5-1` 항목 */
export const sheetList = style({
  display: 'grid',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const sheetItem = style({
  appearance: 'none',
  width: '100%',
  height: 48,
  padding: `0 ${vars.dimension.x2}`,
  border: 0,
  background: 'transparent',
  textAlign: 'left',
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  fontSize: 16,
  fontWeight: 400,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { color: vars.color.fg.disabled, cursor: 'default' },
  },
});
