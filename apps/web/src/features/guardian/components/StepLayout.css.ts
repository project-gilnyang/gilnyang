// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 단계 화면 공통 틀 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/StepLayout.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `㉕`~`㉚` 98:3 · 98:25 · 98:75 값. 하단 버튼 자리는 SOS 작성 화면과 같은 방식.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

// ── 헤더 (✕ 또는 < + 가운데 제목, 높이 56) ──
export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
  paddingInline: vars.spacingX.globalGutter,
});

/** 아이콘은 24px, 누르는 영역은 40px(바깥 여백 -8px로 자리는 그대로) */
export const leadingButton = style({
  position: 'absolute',
  left: `calc(${vars.spacingX.globalGutter} - 8px)`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const leadingIcon = style({ width: 24, height: 24 });

export const headerTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});

// ── 진행 막대 (높이 3, 회색 바탕 위 주황) ──
export const progressTrack = style({
  height: 3,
  background: vars.color.bg.neutralWeak,
});

export const progressBar = style({
  height: '100%',
  background: vars.color.bg.brandSolid,
});

// ── 본문 (위 25 · 좌우 20) ──
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  padding: `25px ${vars.dimension.x5}`,
  // 하단 고정 버튼(52) + 아래 여백(16) + 위 여백(16) + 안전 영역
  paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
});

// ── 하단 고정 버튼 ──
export const ctaDock = style({
  position: 'fixed',
  zIndex: 10,
  right: 0,
  bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  display: 'flex',
  justifyContent: 'center',
  paddingInline: vars.spacingX.globalGutter,
  pointerEvents: 'none',
});

export const ctaInner = style({
  display: 'flex',
  gap: vars.dimension.x3,
  width: '100%',
  maxWidth: '408px',
  pointerEvents: 'auto',
});

/** `이전`은 너비 100, 글자는 회색(#555D6D) */
export const prevButton = style({
  flex: '0 0 100px',
  color: vars.color.fg.neutralMuted,
});

export const nextButton = style({ flex: 1, minWidth: 0 });

// ── 단계 제목 묶음 (제목 16 Bold + 설명 13) ──
export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
});

export const introTitle = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

export const introText = style({
  margin: 0,
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});
