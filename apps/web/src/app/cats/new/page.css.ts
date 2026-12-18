// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 페이지 임시 화면 스타일
// 📍 이 파일: apps/web/src/app/cats/new/page.css.ts
// 🔨 상태: TODO(B) ㉝ 정보 입력이 들어오면 지운다.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const placeholder = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x4,
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

export const art = style({
  position: 'relative',
  width: '100%',
  aspectRatio: '430 / 270',
});

export const placeholderText = style({
  margin: 0,
  padding: `0 ${vars.dimension.x4}`,
  fontSize: 14,
  lineHeight: 1.5,
  color: vars.color.fg.neutralMuted,
});
