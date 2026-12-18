// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 사용자 앱 프레임 스타일
// 📍 이 파일: packages/ui/src/layouts/AppLayout/AppLayout.css.ts
// 🔗 협력 및 연결 — AppLayout.tsx
// 📚 근거 — 정책 05 §3.2, 정책 07 전역 레이아웃 규칙.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  width: '100%',
  maxWidth: '430px',
  minHeight: '100dvh',
  marginInline: 'auto',
  background: vars.color.bg.layerDefault,
});
