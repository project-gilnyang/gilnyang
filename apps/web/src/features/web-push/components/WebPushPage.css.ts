// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일 (알림 설정 `MY11`)
// 📍 이 파일: apps/web/src/features/web-push/components/WebPushPage.css.ts
// 🔨 상태: 구현(2026-12-30) — Figma `MY11` 351:603 값. 새 색 없음.
//    시안 위치: 머리말 56 아래 `알림 받기` 글자 top 94 · 설명 120 · 스위치 top 102(48×28) · 구분선 162 · 안내 178.
//    글자 줄 높이는 브라우저와 맞추려고 px로 고정했어요(16→19 · 13→16, 프로필 수정 화면과 같은 방식).
//    스위치 모양은 어드민 점검 설정(`MaintenanceForm.css.ts`)과 같고 꺼짐 색은 시안에 없어 `fg.disabled`로 정했어요.
// 🔗 협력 및 연결 — WebPushPage.tsx
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const gutter = vars.spacingX.globalGutter;

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
});

/* ───────── 머리말 ───────── */

export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
});

export const backButton = style({
  position: 'absolute',
  left: 12,
  display: 'flex',
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const backIcon = style({ width: 28, height: 28 });

export const title = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '22px',
});

/* ───────── 본문 ───────── */

export const body = style({
  padding: `38px ${gutter} 0`,
});

/** `알림 받기` 글자 + 설명(왼쪽)과 스위치(오른쪽) */
export const row = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 16,
  paddingBottom: 10,
  borderBottom: `1px solid ${vars.color.bg.neutralWeak}`,
});

export const labels = style({
  display: 'flex',
  flexDirection: 'column',
  width: 300,
  maxWidth: '100%',
});

export const label = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 400,
  lineHeight: '19px',
});

export const description = style({
  margin: '7px 0 0',
  fontSize: 13,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

/** 스위치 바탕(48×28). 켜짐은 브랜드 주황, 꺼짐은 회색이에요. 글자 첫 줄과 높이를 맞추려고 8px 내려요. */
export const switchTrack = style({
  position: 'relative',
  flexShrink: 0,
  width: 48,
  height: 28,
  marginTop: 8,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.fg.disabled,
  cursor: 'pointer',
  selectors: {
    '&[aria-checked="true"]': { background: vars.color.bg.brandSolid },
    '&:disabled': { cursor: 'default', opacity: 0.6 },
    '&:focus-visible': {
      outline: `2px solid ${vars.color.stroke.focusRing}`,
      outlineOffset: 2,
    },
  },
  '@media': {
    '(prefers-reduced-motion: no-preference)': { transition: 'background-color 0.2s ease' },
  },
});

/** 스위치 동그라미(24). 꺼짐은 왼쪽, 켜짐은 오른쪽 끝에서 2px 안쪽이에요. */
export const switchKnob = style({
  position: 'absolute',
  top: 2,
  left: 2,
  width: 24,
  height: 24,
  borderRadius: vars.radius.full,
  background: vars.color.fg.onBrandSolid,
  selectors: {
    '[aria-checked="true"] > &': { transform: 'translateX(20px)' },
  },
  '@media': {
    '(prefers-reduced-motion: no-preference)': { transition: 'transform 0.2s ease' },
  },
});

export const note = style({
  margin: '15px 0 0',
  fontSize: 13,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

/** iPhone·iPad에서 홈 화면에 추가하지 않았을 때 안내(시안에 없는 줄이라 본문 안내와 같은 모양) */
export const iosHint = style({
  margin: '12px 0 0',
  fontSize: 13,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

export const hint = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  lineHeight: 1.5,
});

/* ───────── 불러오는 중 · 오류 ───────── */

export const skeletonRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 16,
});

export const skeletonLabels = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 7,
});

export const errorWrap = style({ padding: `40px ${gutter} 0` });
