import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x1,
  fontFamily: vars.typography.fontFamily,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '17px',
  color: vars.color.fg.neutralMuted,
});

export const slot = style({
  display: 'grid',
  placeItems: 'center',
  minWidth: vars.dimension.x8,
  height: vars.dimension.x8,
  paddingInline: vars.dimension.x1,
});

export const page = style([
  slot,
  {
    borderRadius: vars.radius.r2,
    font: 'inherit',
    color: vars.color.fg.neutralMuted,
    selectors: {
      '&[aria-disabled="true"]': { color: vars.color.fg.placeholder, cursor: 'not-allowed' },
      '&:hover:not([aria-disabled]):not([aria-current])': { background: vars.color.bg.neutralWeak },
      '&[aria-current]': {
        background: vars.color.bg.brandSolid,
        color: vars.color.fg.onBrandSolid,
        fontWeight: 700,
      },
    },
  },
]);

// Figma 1005:1051의 ‹ ›는 32px 버튼 안의 Noto Sans KR 문자다.
export const arrow = style({
  display: 'block',
  minWidth: 5,
  lineHeight: '17px',
  color: 'inherit',
});
