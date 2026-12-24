// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 사진 슬라이더 스타일
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotPhotoSlider.css.ts
// 🔨 상태: 구현(2026-12-24)
// 📚 근거 — 03 §6.4 · §6.9, Figma ⑥ ~ ⑩-2 · ㉞ (83:2 · 83:29 · 83:56 · 83:106 · 156:230 · 662:720)
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({ position: 'relative', flexShrink: 0, height: 360 });

export const viewport = style({ overflow: 'hidden', height: '100%' });

export const track = style({ display: 'flex', height: '100%', touchAction: 'pan-y pinch-zoom' });

export const slide = style({ flex: '0 0 100%', minWidth: 0 });

export const image = style({ width: '100%', height: '100%' });

export const counter = style({
  position: 'absolute',
  right: vars.spacingX.globalGutter,
  bottom: 12,
  margin: 0,
  padding: '4px 10px',
  borderRadius: vars.radius.r3,
  background: 'rgba(0, 0, 0, 0.5)',
  color: vars.color.fg.onNeutralSolid,
  fontSize: 12,
  fontWeight: 500,
});
