// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 상세 화면 스타일 (Figma `⑦-1` 327:447 · `⑧-2` 327:479 · `⑰` 84:297 · `⑱` 84:325 · `⑲` 84:353 · `⑳` 89:2 · `㊱` 170:254)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosDetailPage.css.ts
// 🔨 상태: 구현(2026-12-22) — Figma 값. 지도는 C의 StaticMap(주황 📍 핀)이라 Figma의 초록 🍚 핀과 달라요. · 로딩 스켈레톤 · 오류 ㊽ 스타일 추가(2026-12-23).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

// ── 헤더 (‹ + 가운데 제목, 높이 56) ──
export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
  paddingInline: vars.spacingX.globalGutter,
});

export const backButton = style({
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

export const backIcon = style({ width: 24, height: 24 });

export const headerTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});

// ── 본문 ──
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.dimension.x5,
  padding: `${vars.dimension.x5} ${vars.spacingX.globalGutter}`,
});

/** 아래 고정 영역(버튼 · 안내)과 겹치지 않게 남겨 두는 높이. 버튼 두 개(52 + 44) + 안내 줄 + 여백 */
export const bottomSpacer = style({
  flexShrink: 0,
  height: 'calc(150px + env(safe-area-inset-bottom, 0px))',
});

export const badge = recipe({
  base: {
    margin: 0,
    padding: `6px 10px`,
    borderRadius: vars.radius.r2,
    fontSize: 12,
    fontWeight: 700,
    lineHeight: '16px',
  },
  variants: {
    tone: {
      critical: { background: vars.color.bg.criticalWeak, color: vars.color.fg.critical },
      positive: { background: vars.color.bg.positiveWeak, color: vars.color.fg.positiveContrast },
      neutral: { background: vars.color.bg.neutralWeak, color: vars.color.fg.neutralMuted },
    },
  },
});

/** 제목 줄: 긴 닉네임도 자르지 않고 자연스럽게 줄바꿈 (정책 04 §6.8) */
export const title = style({
  margin: 0,
  width: '100%',
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  wordBreak: 'break-all',
  color: vars.color.fg.neutral,
});

// ── 상태 콜아웃 (Figma StatusCallout Positive) ──
export const callout = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x3,
  width: '100%',
  padding: `14px ${vars.dimension.x4}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.positiveWeak,
  color: vars.color.fg.positiveContrast,
});

export const calloutEmoji = style({ flexShrink: 0, fontSize: 22 });

export const calloutTexts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x0_5,
  flex: 1,
  minWidth: 0,
});

/** 첫 줄 닉네임은 한 줄 말줄임 (Figma ⑱-1) */
export const calloutName = style({
  margin: 0,
  overflow: 'hidden',
  fontSize: 16,
  fontWeight: 700,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const calloutText = style({ margin: 0, fontSize: 14 });

// ── 밥자리 카드 ──
export const spotCard = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
  width: '100%',
  padding: 14,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
});

export const spotRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x3,
  minWidth: 0,
});

export const spotThumb = style({
  position: 'relative',
  flexShrink: 0,
  width: 48,
  height: 48,
  overflow: 'hidden',
  borderRadius: 10,
  background: vars.color.bg.neutralWeak,
});

export const spotTexts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1,
  minWidth: 0,
});

export const spotName = style({
  margin: 0,
  overflow: 'hidden',
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: vars.color.fg.neutral,
});

export const spotAddress = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

export const spotMap = style({
  width: '100%',
  height: 110,
  overflow: 'hidden',
  borderRadius: 10,
});

// ── 요청 날짜 · 메모 ──
export const infoGroup = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x5,
  width: '100%',
});

export const infoRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.dimension.x3,
});

export const infoLabel = style({
  flexShrink: 0,
  width: 76,
  margin: 0,
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const infoValue = style({
  flex: 1,
  minWidth: 0,
  margin: 0,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
});

export const memoGroup = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
});

export const memoBox = style({
  margin: 0,
  padding: vars.dimension.x4,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
  fontSize: 14,
  lineHeight: '19px',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
  color: vars.color.fg.neutralMuted,
});

// ── 아래 고정 영역 ──
export const dock = style({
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

export const dockInner = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: vars.dimension.x2,
  width: '100%',
  maxWidth: '408px',
  pointerEvents: 'auto',
});

export const dockNote = style({
  margin: 0,
  fontSize: 13,
  textAlign: 'center',
  color: vars.color.fg.neutralMuted,
});

/** 글자만 있는 버튼 (`급식 인계 포기하기` · `완료 취소하기`) */
export const textButton = style({
  height: 44,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: 500,
  color: vars.color.fg.neutralMuted,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { color: vars.color.fg.disabled, cursor: 'default' },
  },
});

/** ⑳ `🎉 급식 완료를 알렸어요` (누르는 버튼이 아니라 상태 표시) */
export const doneBanner = style({
  margin: 0,
  padding: vars.dimension.x4,
  border: `1px solid ${vars.color.stroke.positiveSolid}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.positiveWeak,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '19px',
  textAlign: 'center',
  color: vars.color.fg.positiveContrast,
});

/** ㊱ · ㊱-1 `ⓘ 밥자리가 삭제되어 마감된 요청이에요.` */
export const infoBar = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x2,
  margin: 0,
  padding: `14px ${vars.dimension.x4}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralWeak,
  fontSize: 14,
  color: vars.color.fg.neutralMuted,
});

export const infoIcon = style({ flexShrink: 0, width: 20, height: 20 });

// ── 로딩 스켈레톤 (㊻ 패턴) ──
export const skeletonTexts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
  flex: 1,
  minWidth: 0,
});

/** 화면에는 안 보이고 화면 읽기 프로그램에만 읽히는 안내 */
export const visuallyHidden = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});

// ── 불러오기 실패 ㊽ (돌봄 탭 ㊲-3과 같은 모양) ──
export const errorState = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x2,
  flex: 1,
  padding: `${vars.dimension.x16} ${vars.spacingX.globalGutter}`,
  textAlign: 'center',
});

export const errorIcon = style({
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

export const errorTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  color: vars.color.fg.neutral,
});

export const errorText = style({
  margin: `0 0 ${vars.dimension.x3}`,
  fontSize: 14,
  lineHeight: 1.5,
  color: vars.color.fg.neutralMuted,
});
