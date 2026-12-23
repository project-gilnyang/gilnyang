// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 탭 화면 스타일 (Figma `㊲` 175:357 · 로딩 285:393 · 오류 285:473 · 빈 화면 175:956)
// 📍 이 파일: apps/web/src/features/care-logs/components/CareLogsPage.css.ts
// 🔨 상태: 구현(2026-12-22)
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

/** 탭 헤더 + 달력을 위에 고정 (흰 배경) */
export const stickyTop = style({
  position: 'sticky',
  top: 0,
  zIndex: 1,
  background: vars.color.bg.layerDefault,
});

export const calendar = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: `${vars.dimension.x2} ${vars.spacingX.globalGutter} ${vars.dimension.x3}`,
});

export const monthRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: 28,
});

export const monthButton = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x1_5,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  fontSize: 20,
  fontWeight: 700,
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const monthChevron = style({
  width: 16,
  height: 16,
  strokeWidth: 2.5,
});

export const todayChip = style({
  padding: `${vars.dimension.x1_5} ${vars.dimension.x3}`,
  border: 'none',
  borderRadius: vars.radius.r4,
  background: vars.color.bg.neutralWeak,
  fontFamily: 'inherit',
  fontSize: 13,
  fontWeight: 700,
  color: vars.color.fg.neutralMuted,
  cursor: 'pointer',
});

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  // 아래 탭바(92px)에 가리지 않게
  padding: `${vars.dimension.x1} ${vars.spacingX.globalGutter} 108px`,
});

/** 빈 화면 · 오류: 헤더 아래 남은 높이에서 가운데보다 조금 위 (B의 안부 탭과 같은 방식) */
export const centerState = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x2,
  minHeight: 'calc(100dvh - 300px - env(safe-area-inset-bottom, 0px))',
  textAlign: 'center',
});

export const stateIcon = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 96,
  height: 96,
  marginBottom: vars.dimension.x2,
  borderRadius: vars.radius.full,
  background: vars.color.bg.neutralWeak,
  fontSize: 48,
  lineHeight: 1,
});

export const stateTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  color: vars.color.fg.neutral,
});

export const stateText = style({
  margin: `0 0 ${vars.dimension.x3}`,
  fontSize: 14,
  lineHeight: 1.5,
  color: vars.color.fg.neutralMuted,
});

export const primaryLink = style({
  display: 'inline-flex',
  alignItems: 'center',
  height: 44,
  padding: `0 ${vars.dimension.x5}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.brandSolid,
  fontSize: 16,
  fontWeight: 700,
  color: vars.color.fg.onBrandSolid,
  textDecoration: 'none',
});

const pulse = keyframes({
  '0%, 100%': { opacity: 1 },
  '50%': { opacity: 0.5 },
});

/** 카드 자리 스켈레톤 (㊲-2) */
export const skeletonCard = style({
  height: 300,
  borderRadius: vars.radius.r4,
  background: vars.color.bg.neutralWeak,
  animation: `${pulse} 1.5s ease-in-out infinite`,
  '@media': {
    '(prefers-reduced-motion: reduce)': { animation: 'none' },
  },
});

export const visuallyHidden = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});
