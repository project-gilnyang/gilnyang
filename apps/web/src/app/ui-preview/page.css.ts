// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 UI 미리보기 스타일
// 📍 이 파일: apps/web/src/app/ui-preview/page.css.ts
// 🔨 상태: 미리보기 화면 전용 vanilla-extract 스타일.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'grid',
  gap: vars.dimension.x6,
  width: 'min(100% - 32px, 960px)',
  margin: '0 auto',
  paddingBlock: vars.dimension.x8,
  color: vars.color.fg.neutral,
});

export const section = style({
  display: 'grid',
  gap: vars.dimension.x3,
  padding: vars.dimension.x4,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
});

export const buttonGroup = style({
  display: 'grid',
  gap: vars.dimension.x3,
  paddingBlock: vars.dimension.x4,
  borderBottom: `1px solid ${vars.color.stroke.neutralMuted}`,
});

export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.dimension.x3,
});

export const modalActions = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.dimension.x3,
  width: '100%',
  maxWidth: '334px',
});

export const controls = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.dimension.x3,
});

export const status = style({
  minHeight: vars.dimension.x5,
  color: vars.color.fg.neutralMuted,
});

export const customClass = style({
  boxShadow: `0 0 0 3px ${vars.color.stroke.focusRing}`,
});

export const modalInputLabel = style({
  display: 'grid',
  gap: vars.dimension.x2,
  fontWeight: 700,
});

export const modalInput = style({
  minHeight: vars.dimension.x12,
  paddingInline: vars.dimension.x3,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  font: 'inherit',
});

export const longContent = style({
  display: 'grid',
  gap: vars.dimension.x3,
  color: vars.color.fg.neutralMuted,
  lineHeight: '22px',
});

export const longParagraph = style({ margin: 0 });

export const modalNote = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});

export const appLayoutViewport = style({
  maxWidth: '100%',
  marginInline: 'auto',
  outline: `1px dashed ${vars.color.stroke.neutralMuted}`,
});

export const appLayoutCustom = style({
  outline: `1px solid ${vars.color.stroke.focusRing}`,
});

export const appLayoutContent = style({
  display: 'grid',
  gap: vars.dimension.x3,
  padding: vars.dimension.x4,
});

export const appLayoutFullWidth = style({
  width: '100%',
  padding: vars.dimension.x4,
  background: vars.color.bg.neutralWeak,
  textAlign: 'center',
});

export const tabBarPreviewViewport = style({
  maxWidth: '100%',
  marginInline: 'auto',
  outline: `1px dashed ${vars.color.stroke.neutralMuted}`,
});

export const tabBarAppFrame = style({
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
});

export const tabBarContent = style({
  display: 'flex',
  flex: '1 0 auto',
  flexDirection: 'column',
  gap: vars.dimension.x3,
  padding: vars.dimension.x4,
  // 아래 92px은 콘텐츠 간격 16px + TabBar 64px + dock 하단 여백 12px이다.
  paddingBottom: '92px',
  background: vars.color.bg.neutralWeak,
});

export const tabBarBackgroundCard = style({
  display: 'grid',
  flex: '1 0 auto',
  alignContent: 'start',
  gap: vars.dimension.x2,
  minHeight: '240px',
  padding: vars.dimension.x4,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerFloating,
  color: vars.color.fg.neutralMuted,
});

export const tabBarDock = style({
  zIndex: 1,
  display: 'flex',
  justifyContent: 'center',
  // TabBar 64px + 아래 여백 12px만 본문 예약 영역 위에 겹친다.
  marginTop: '-76px',
  paddingInline: vars.dimension.x4,
  paddingBottom: vars.dimension.x3,
});

export const sheetActionList = style({
  display: 'grid',
  width: '100%',
});

export const sheetAction = style({
  display: 'flex',
  alignItems: 'center',
  width: '100%',
  minHeight: '56px',
  paddingInline: vars.dimension.x2,
  border: 0,
  background: 'transparent',
  color: vars.color.fg.neutral,
  fontFamily: vars.typography.fontFamily,
  fontSize: 17,
  fontWeight: 500,
  textAlign: 'left',
  cursor: 'pointer',
});

export const sheetActionDanger = style({
  color: vars.color.fg.critical,
});

export const sheetBodyText = style({
  display: 'grid',
  gap: vars.dimension.x3,
  color: vars.color.fg.neutralMuted,
  fontSize: 15,
  lineHeight: '22px',
});

export const sheetForm = style({
  display: 'grid',
  gap: vars.dimension.x2,
  color: vars.color.fg.neutral,
  fontWeight: 500,
});

export const sheetTextarea = style({
  width: '100%',
  minHeight: '120px',
  padding: vars.dimension.x3,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  font: 'inherit',
  lineHeight: '22px',
  resize: 'vertical',
});

export const sheetCharacterCount = style({
  justifySelf: 'end',
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
  fontWeight: 400,
});

export const sheetLongContent = style({
  display: 'grid',
  gap: vars.dimension.x3,
  color: vars.color.fg.neutralMuted,
  lineHeight: '22px',
});

export const sheetInput = style({
  width: '100%',
  minHeight: vars.dimension.x12,
  paddingInline: vars.dimension.x3,
  border: `1px solid ${vars.color.stroke.neutralMuted}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  font: 'inherit',
});

export const snackbarStaticSample = style({
  display: 'grid',
  gap: vars.dimension.x2,
  width: '100%',
  maxWidth: '398px',
  marginInline: 'auto',
  color: vars.color.fg.neutralMuted,
  fontSize: 13,
});

export const snackbarPreviewViewport = style({
  minWidth: 0,
  width: '100%',
  maxWidth: '100%',
  marginInline: 'auto',
  outline: `1px dashed ${vars.color.stroke.neutralMuted}`,
});

export const snackbarSection = style({
  minWidth: 0,
  maxWidth: '100%',
});

export const snackbarStatus = style({
  minWidth: 0,
  maxWidth: '100%',
  overflowWrap: 'anywhere',
});

export const snackbarPreviewAppLayout = style({
  display: 'flex',
  flexDirection: 'column',
  selectors: {
    '&&': {
      height: '380px',
      minHeight: '380px',
      maxHeight: '400px',
    },
  },
});

export const snackbarCanvas = style({
  position: 'relative',
  flex: '1 1 auto',
  minWidth: 0,
  minHeight: 0,
  background: vars.color.bg.neutralWeak,
});

export const snackbarCanvasContent = style({
  display: 'grid',
  gap: vars.dimension.x3,
  minWidth: 0,
  padding: vars.dimension.x4,
  paddingBottom: '112px',
});

export const snackbarTabBarSampleDock = style({
  position: 'absolute',
  zIndex: 10,
  right: 0,
  bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  display: 'flex',
  justifyContent: 'center',
  paddingInline: vars.spacingX.globalGutter,
});

export const snackbarTabBarViewportDock = style({
  position: 'fixed',
  zIndex: 10,
  right: 0,
  bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  display: 'flex',
  justifyContent: 'center',
  paddingInline: vars.spacingX.globalGutter,
});

export const snackbarHostSample = style({
  position: 'absolute',
  zIndex: 1100,
  right: 0,
  bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  paddingInline: vars.spacingX.globalGutter,
});

export const snackbarHostSampleWithTabBar = style({
  position: 'absolute',
  zIndex: 1100,
  right: 0,
  bottom: 'calc(92px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  paddingInline: vars.spacingX.globalGutter,
});

export const snackbarHostViewport = style({
  position: 'fixed',
  zIndex: 1100,
  right: 0,
  bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  paddingInline: vars.spacingX.globalGutter,
});

export const snackbarHostViewportWithTabBar = style({
  position: 'fixed',
  zIndex: 1100,
  right: 0,
  bottom: 'calc(92px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  paddingInline: vars.spacingX.globalGutter,
});
