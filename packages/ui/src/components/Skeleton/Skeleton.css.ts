// 담당 E · ㊻의 회색은 기존 테마의 neutralWeak를 사용한다.
import { keyframes, style, styleVariants } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const pulse = keyframes({
  from: { opacity: 1 },
  to: { opacity: 0.45 },
});

export const block = style({
  display: 'block',
  width: '100%',
  background: vars.color.bg.neutralWeak,
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${pulse} 1s ease-in-out infinite alternate`,
    },
  },
});

export const shape = styleVariants({
  rect: { height: '100%', borderRadius: vars.radius.r4 },
  text: { height: vars.dimension.x4, borderRadius: vars.radius.r2 },
  circle: {
    aspectRatio: '1',
    alignSelf: 'start',
    flexShrink: 0,
    borderRadius: vars.radius.full,
  },
});
