// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 TabBar 스타일
// 📍 이 파일: packages/ui/src/navigation/TabBar/TabBar.css.ts
// 🔨 상태: Figma 치수 및 기존 theme 색상 토큰 적용.
// 🔗 협력 및 연결 — TabBar.tsx, packages/theme.
// ══════════════════════════════════════════════════════════════
import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  alignItems: 'stretch',
  width: '100%',
  maxWidth: '408px',
  height: '64px',
  border: `1px solid color-mix(in srgb, ${vars.color.fg.onNeutralSolid} 70%, transparent)`,
  borderRadius: vars.radius.full,
  background: `color-mix(in srgb, ${vars.color.fg.onNeutralSolid} 55%, transparent)`,
  boxShadow: `0 8px 16px color-mix(in srgb, ${vars.color.fg.neutral} 14%, transparent), inset 0 1px 0 color-mix(in srgb, ${vars.color.fg.onNeutralSolid} 90%, transparent)`,
  // -webkit-과 함께 적으면 빌드에서 표준 속성이 빠져 Chrome에 블러가 안 걸림. -webkit-은 빌드가 자동 생성함.
  backdropFilter: 'blur(24px)',
});

export const item = style({
  display: 'flex',
  minWidth: 0,
  flexDirection: 'column',
  alignItems: 'center',
  gap: '4px',
  paddingTop: '8px',
  color: 'inherit',
  textDecoration: 'none',
  WebkitTapHighlightColor: 'transparent',
});

export const activeItem = style({
  color: vars.color.fg.brand,
});

export const inactiveItem = style({
  color: vars.color.fg.neutralSubtle,
});

export const icon = style({
  position: 'relative',
  display: 'grid',
  width: '24px',
  height: '24px',
  flex: '0 0 24px',
  placeItems: 'center',
});

globalStyle(`${icon} svg`, {
  display: 'block',
  width: '24px',
  height: '24px',
  flexShrink: 0,
});

export const label = style({
  overflow: 'hidden',
  maxWidth: '100%',
  fontFamily: vars.typography.fontFamily,
  fontSize: '12px',
  lineHeight: '15px',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const activeLabel = style({
  color: vars.color.fg.brandContrast,
  fontWeight: 700,
});

export const inactiveLabel = style({
  color: vars.color.fg.neutralMuted,
  fontWeight: 400,
});

export const notificationDot = style({
  position: 'absolute',
  top: 0,
  right: 0,
  width: '4px',
  height: '4px',
  borderRadius: vars.radius.full,
  background: vars.color.bg.criticalSolid,
});

export const visuallyHidden = style({
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  clipPath: 'inset(50%)',
});
