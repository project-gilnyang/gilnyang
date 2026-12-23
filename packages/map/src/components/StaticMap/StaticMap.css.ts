// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/StaticMap/StaticMap.css.ts
import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';

// 크기는 부모가 정한다. 부모에 높이가 없으면 지도 높이가 0이다. 버튼을 지도 위에 겹치기 위해 position: relative 사용
export const wrapper = style({
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  position: 'relative',
});

export const map = style({
  width: '100%',
  height: '100%',
});

// 지도 한가운데의 핀. Figma `663:727`과 같다(40px 원, 주황 테두리 3px).
// 테두리는 시안 값 #FF6600이라 같은 색인 bg.brandSolid를 쓴다(stroke.brandSolid는 더 진한 #E14D00).
export const pin = style({
  position: 'absolute',
  zIndex: 1,
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  width: 40,
  height: 40,
  border: `3px solid ${vars.color.bg.brandSolid}`,
  borderRadius: 999,
  background: vars.color.bg.layerFloating,
  fontSize: 20,
  lineHeight: 1,
  pointerEvents: 'none',
});

// 지도 전체를 덮는 공통 모양. 카카오 정적 지도의 링크보다 위에 놓여 클릭을 가로챈다
const overlayBase = {
  position: 'absolute',
  inset: 0,
  zIndex: 1,
} as const;

// OnClick이 없을 때: 클릭만 막는 덮개 (카카오맵으로 넘어가지 않게)
export const blocker = style({
  ...overlayBase,
});

// OnClick이 있을 때: 누를 수 있는 투명 버튼
export const overlayButton = style({
  ...overlayBase,
  display: 'flex',
  alignItems: 'flex-end',
  justifyContent: 'flex-end',
  padding: vars.dimension.x3,
  border: 0,
  backgroundColor: 'transparent',
  cursor: 'pointer',
});

// "위치 바꾸기" 칩
export const chip = style({
  padding: `4px ${vars.dimension.x3}`,
  borderRadius: 999,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  fontSize: 13,
  fontWeight: 700,
  boxShadow: '0 1px 4px rgba(0, 0, 0, 0.2)',
});
