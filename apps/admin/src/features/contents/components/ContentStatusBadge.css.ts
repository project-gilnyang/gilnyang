// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 배지 스타일
// 📍 이 파일: apps/admin/src/features/contents/components/ContentStatusBadge.css.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ContentStatusBadge.tsx
// ══════════════════════════════════════════════════════════════
import { style, styleVariants } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const { color, radius } = vars;

const badge = style({
  display: 'inline-flex',
  alignItems: 'center',
  padding: '3px 8px',
  borderRadius: radius.r6,
  fontSize: 12,
  fontWeight: 700,
  lineHeight: '16px',
  whiteSpace: 'nowrap',
});

export const tone = styleVariants({
  positive: [badge, { background: color.bg.positiveWeak, color: color.fg.positiveContrast }],
  critical: [badge, { background: color.bg.criticalWeak, color: color.fg.criticalContrast }],
  muted: [badge, { background: color.bg.neutralWeak, color: color.fg.neutralMuted }],
  warning: [badge, { background: color.bg.warningWeak, color: color.fg.warningContrast }],
});
