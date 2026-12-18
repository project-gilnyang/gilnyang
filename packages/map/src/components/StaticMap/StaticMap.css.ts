// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/StaticMap/StaticMap.css.ts
import { style } from '@vanilla-extract/css';

// 크기는 부모가 정한다. 부모에 높이가 없으면 지도 높이가 0이다.
export const wrapper = style({
  width: '100%',
  height: '100%',
  overflow: 'hidden',
});

export const map = style({
  width: '100%',
  height: '100%',
});
