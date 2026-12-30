// 담당 E · A4 시안. 공통 표의 행 높이와 페이지네이션은 그대로 쓴다.
import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';

export const header = style({
  display: 'grid',
  gap: vars.dimension.x1_5,
  minHeight: 56,
  marginBottom: vars.dimension.x10,
  overflowWrap: 'anywhere',
});

export const title = style({ fontSize: 26, fontWeight: 700, lineHeight: '31px' });

export const subtitle = style({
  fontSize: 15,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

export const toolbar = style([
  subtitle,
  {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vars.dimension.x4,
    fontWeight: 500,
  },
]);

export const writeButton = style({ minWidth: 116 });

export const titleLink = style({
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
  ':hover': { textDecoration: 'underline' },
});

export const email = style({ overflowWrap: 'anywhere' });

export const viewLink = style({
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  ':hover': { textDecoration: 'underline' },
});
