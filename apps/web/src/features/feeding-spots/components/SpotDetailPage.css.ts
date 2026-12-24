// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 상세 화면 스타일
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotDetailPage.css.ts
// 🔨 상태: 구현(2026-12-24)
// 📚 근거 — 03 §6.4 · §6.9, Figma ⑥ ~ ⑩-2 · ㉞ (83:2 · 83:29 · 83:56 · 83:106 · 156:230 · 662:720)
// ══════════════════════════════════════════════════════════════
import { style, styleVariants } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

export const backButton = style({
  position: 'absolute',
  zIndex: 2,
  top: 14,
  left: vars.spacingX.globalGutter,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.bg.layerFloating,
  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const backIcon = style({ width: 20, height: 20 });

export const error = style({ display: 'flex', flex: 1, alignItems: 'center' });

export const content = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.dimension.x5,
  padding: `${vars.dimension.x6} ${vars.spacingX.globalGutter}`,
});

export const banner = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  margin: 0,
  padding: '12px 14px',
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralWeak,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  fontWeight: 500,
});

export const bannerIcon = style({ flexShrink: 0, width: 20, height: 20 });

export const heading = style({ display: 'flex', flexDirection: 'column', gap: vars.dimension.x2 });

export const title = style({
  margin: 0,
  color: vars.color.fg.neutral,
  fontSize: 20,
  fontWeight: 700,
  lineHeight: '27px',
  wordBreak: 'break-all',
});

export const meta = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
  lineHeight: '18px',
  whiteSpace: 'pre-wrap',
});

export const divider = style({
  width: '100%',
  height: 1,
  margin: 0,
  border: 0,
  background: vars.color.bg.neutralWeak,
});

export const section = style({ display: 'flex', flexDirection: 'column', gap: 10 });

export const sectionTitle = style({
  margin: 0,
  color: vars.color.fg.neutral,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
});

export const text = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  lineHeight: '19px',
});

export const map = style({
  height: 120,
  overflow: 'hidden',
  borderRadius: vars.radius.r3,
});

export const mapPin = style({ width: 44, height: 44, borderColor: vars.color.bg.positiveSolid });

export const memo = style([
  text,
  {
    padding: vars.dimension.x4,
    borderRadius: vars.radius.r3,
    background: vars.color.bg.neutralWeak,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
]);

export const bottom = style({
  position: 'sticky',
  zIndex: 2,
  bottom: 0,
  padding: `${vars.dimension.x3} ${vars.spacingX.globalGutter}`,
  paddingBottom: `calc(${vars.dimension.x6} + env(safe-area-inset-bottom, 0px))`,
  background: vars.color.bg.layerDefault,
});

const calloutBase = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x3,
  padding: '14px 16px',
  borderRadius: vars.radius.r3,
  textDecoration: 'none',
});

export const callout = styleVariants({
  warning: [
    calloutBase,
    { background: vars.color.bg.warningWeak, color: vars.color.fg.warningContrast },
  ],
  positive: [
    calloutBase,
    { background: vars.color.bg.positiveWeak, color: vars.color.fg.positiveContrast },
  ],
});

export const calloutEmoji = style({ fontSize: 22 });

export const calloutTexts = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
});

export const calloutTitle = style({
  overflow: 'hidden',
  fontSize: 16,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const calloutText = style({ fontSize: 14 });

export const calloutChevron = style({ flexShrink: 0, width: 20, height: 20 });
