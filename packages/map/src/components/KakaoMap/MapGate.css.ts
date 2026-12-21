// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/KakaoMap/MapGate.css.ts
//
// 지도 로딩 자리표시와 오류 상자 스타일. 부모 크기를 채운다. 색은 theme 변수만 쓴다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const box = style({
  width: '100%',
  height: '100%',
  minHeight: 120,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x2,
  padding: vars.dimension.x4,
  backgroundColor: vars.color.bg.neutralWeak,
  color: vars.color.fg.neutralMuted,
  fontFamily: vars.typography.fontFamily,
  textAlign: 'center',
});

export const iconBadge = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  borderRadius: '9999px',
  backgroundColor: vars.color.bg.layerDefault,
  color: vars.color.fg.brand,
  boxShadow: '0 1px 4px rgba(0, 0, 0, 0.06)',
});

export const message = style({
  margin: 0,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const subMessage = style({
  margin: 0,
  fontSize: 12,
  fontWeight: 400,
  lineHeight: '16px',
  color: vars.color.fg.neutralSubtle,
});
