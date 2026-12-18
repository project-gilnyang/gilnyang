// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 제목 줄 스타일 (Figma `125:213`: 높이 56, 제목 18px Bold 가운데)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/RegisterHeader.css.ts
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
  flexShrink: 0,
});

export const back = style({
  position: 'absolute',
  left: vars.dimension.x2,
  top: vars.dimension.x2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

/** Figma 아이콘은 선 두께 2 */
export const backIcon = style({
  width: 24,
  height: 24,
  strokeWidth: 2,
});

export const title = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});
