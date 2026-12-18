// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/KakaoMap/MapGate.css.ts
//
// 지도 로딩 자리표시와 오류 상자 스타일. 부모 크기를 채운다. 색은 theme 변수만 쓴다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const box = style({
  width: '100%',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: vars.color.bg.neutralMuted,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
});
