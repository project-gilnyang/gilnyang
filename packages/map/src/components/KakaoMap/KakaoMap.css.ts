// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/KakaoMap/KakaoMap.css.ts
import { globalStyle, style } from '@vanilla-extract/css';

// 크기는 부모가 정한다. 부모에 높이가 없으면 지도 높이가 0이다.
export const map = style({
  width: '100%',
  height: '100%',
});

// ⚠️ theme의 전역 reset이 `svg, img { max-width: 100% }`를 걸어 두면, 카카오가 지도 위에 크게 깔아 놓는 도형용 svg
//    (Circle · Polyline 등, 부모 너비 0)의 너비가 0이 되어 아무것도 안 보인다. 지도 안에서는 해제한다.
globalStyle(`${map} svg, ${map} img`, {
  maxWidth: 'none',
});
