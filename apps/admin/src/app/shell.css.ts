// 담당: E — 짧은 전환에서는 스켈레톤을 표시하지 않는다.
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const appear = keyframes({ from: { visibility: 'hidden' }, to: { visibility: 'visible' } });

export const loading = style({
  padding: vars.dimension.x4,
  animation: `${appear} 1ms step-end 200ms both`,
});

export const message = style({
  minHeight: '60vh',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.dimension.x4,
  textAlign: 'center',
});

export const description = style({ color: vars.color.fg.neutralMuted });
