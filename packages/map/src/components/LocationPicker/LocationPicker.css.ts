// 👤 담당: C — 위치 선택 (정책 03 §6.6)
// 📍 이 파일: packages/map/src/components/LocationPicker/LocationPicker.css.ts
//
// Figma ㊿-1 `346:453` · ㊿-2 `346:494` · ㊿-3 `346:537` 기준 초안. 색·간격은 theme 토큰만 쓴다.
// 💡 크기는 부모가 정한다. 화면 전체(높이 100%)로 쓰는 것을 가정한다.
import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';

export const root = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  background: vars.color.bg.layerDefault,
  fontFamily: vars.typography.fontFamily,
});

// 지도 영역. 고정 핀의 기준이라 지도와 같은 크기의 relative 상자로 둔다.
export const mapArea = style({
  position: 'relative',
  flex: 1,
  minHeight: 0,
});

const floatingBase = {
  position: 'absolute',
  zIndex: 2,
  background: vars.color.bg.layerFloating,
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.16)',
} as const;

export const closeButton = style({
  ...floatingBase,
  top: vars.dimension.x4,
  left: vars.dimension.x4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  padding: 0,
  border: 0,
  borderRadius: 999,
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

// 위쪽 가운데 제목 칩 ("밥자리 위치" · "마주친 위치")
export const titleChip = style({
  ...floatingBase,
  top: vars.dimension.x4,
  left: '50%',
  transform: 'translateX(-50%)',
  display: 'flex',
  alignItems: 'center',
  height: 40,
  padding: `0 ${vars.dimension.x6}`,
  borderRadius: 999,
  color: vars.color.fg.neutral,
  fontSize: 18,
  fontWeight: 700,
  whiteSpace: 'nowrap',
});

// ㊿-2 3km 밖 안내 배너
export const banner = style({
  position: 'absolute',
  zIndex: 2,
  top: 68,
  left: vars.dimension.x4,
  right: vars.dimension.x4,
  padding: `${vars.dimension.x3} ${vars.dimension.x4}`,
  borderRadius: vars.radius.r2,
  background: vars.color.bg.neutralSolid,
  color: vars.color.fg.onNeutralSolid,
  fontSize: 15,
  fontWeight: 500,
  textAlign: 'center',
});

export const myLocationButton = style({
  ...floatingBase,
  right: vars.dimension.x4,
  // 시트가 지도를 20px 덮으므로(sheet의 marginTop) 그만큼 더 올려 가려지지 않게 한다.
  bottom: `calc(20px + ${vars.dimension.x4})`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  padding: 0,
  border: 0,
  borderRadius: 999,
  color: vars.color.fg.neutralMuted,
  cursor: 'pointer',
});

// 지도 가운데 고정 핀. 아래 그림자 점의 위치가 지도 중심이 되도록 위로 올려 놓는다.
// 지도를 끌 수 있도록 클릭은 통과시킨다.
export const pin = style({
  position: 'absolute',
  zIndex: 1,
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -100%)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  pointerEvents: 'none',
});

export const pinHead = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 48,
  height: 48,
  borderRadius: 999,
  background: vars.color.bg.layerFloating,
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
  fontSize: 24,
  lineHeight: 1,
});

export const pinShadow = style({
  width: 12,
  height: 6,
  marginTop: 4,
  borderRadius: '50%',
  background: vars.color.bg.overlayMuted,
  // 그림자 점의 가운데가 지도 중심에 오도록 반만큼 내린다.
  transform: 'translateY(3px)',
});

// 아래 시트: 선택한 위치 + 확인 버튼
export const sheet = style({
  position: 'relative',
  zIndex: 3,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2,
  marginTop: -20,
  padding: `${vars.dimension.x6} ${vars.dimension.x4} ${vars.dimension.x6}`,
  borderTopLeftRadius: vars.radius.r5,
  borderTopRightRadius: vars.radius.r5,
  background: vars.color.bg.layerFloating,
  boxShadow: '0 -2px 12px rgba(0, 0, 0, 0.08)',
});

export const sheetLabel = style({
  color: vars.color.fg.neutralSubtle,
  fontSize: 14,
});

// 주소가 두 줄이 되어도 시트 높이가 흔들리지 않게 최소 높이를 둔다.
export const sheetAddress = style({
  minHeight: 56,
  margin: 0,
  color: vars.color.fg.neutral,
  fontSize: 18,
  fontWeight: 700,
});

export const sheetAddressMuted = style({
  color: vars.color.fg.neutralSubtle,
  fontWeight: 500,
});
