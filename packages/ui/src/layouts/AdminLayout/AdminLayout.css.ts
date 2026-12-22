// 담당 E · 좁은 창에서는 문서가 가로로 스크롤된다. sticky의 상위에 overflow를 두지 않는다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'grid',
  gridTemplateColumns: '240px minmax(0, 1fr)',
  minWidth: 1280,
  minHeight: '100vh',
});

export const main = style({
  minWidth: 0,
  padding: vars.dimension.x10,
});
