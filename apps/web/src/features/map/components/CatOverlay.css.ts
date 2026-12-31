// ══════════════════════════════════════════════════════════════
// 👤 담당: C — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/map/components/CatOverlay.css.ts
// 🔨 상태: 1단계 구현. Figma ④ `48:2` 치수 기준 (시안 430×932). 브라우저 확인(2026-12-22).
// 🔗 협력 및 연결 — CatOverlay.tsx.
// 📚 근거 — 00 §4.1 색 · 간격. TabBar(z 10) · 목록 시트(z 5)를 덮어야 해서 z 60.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 60,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 22,
  maxWidth: 440,
  margin: '0 auto',
  padding: '110px 16px 32px',
  overflowY: 'auto',
  background: 'rgba(0, 0, 0, 0.46)',
});

export const closeButton = style({
  position: 'absolute',
  top: 48,
  right: 16,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.bg.layerDefault,
  color: vars.color.fg.neutral,
  boxShadow: '0 2px 6px #0000001a',
  cursor: 'pointer',
});

export const closeIcon = style({ width: 20, height: 20 });

export const card = style({ flexShrink: 0 });

export const care = style({ width: '100%', maxWidth: 398, flexShrink: 0 });

export const loading = style({
  margin: 'auto',
  fontSize: 15,
  fontWeight: 700,
  color: vars.color.bg.layerDefault,
});
