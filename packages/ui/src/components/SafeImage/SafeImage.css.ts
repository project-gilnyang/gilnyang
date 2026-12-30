// 담당 E · 이미지와 대체 화면은 바깥 영역의 크기를 바꾸지 않는다.
import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  position: 'relative',
  display: 'block',
  overflow: 'hidden',
});

// 화면에서 넘긴 className의 크기가 CSS 로드 순서와 관계없이 우선한다.
globalStyle(`:where(${root})`, { width: '100%', height: '100%' });

export const placeholder = style({
  backgroundColor: vars.color.bg.neutralWeak,
});

export const image = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

export const fallback = style({
  position: 'absolute',
  inset: 0,
  display: 'grid',
  placeItems: 'center',
  containerType: 'size',
});

export const emoji = style({
  fontSize: `min(50cqmin, ${vars.dimension.x16})`,
  lineHeight: 1,
});
