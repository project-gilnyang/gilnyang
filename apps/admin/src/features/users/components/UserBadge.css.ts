// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 상태·역할·초대 코드 배지 스타일
// 📍 이 파일: apps/admin/src/features/users/components/UserBadge.css.ts
// 🔨 상태: 구현(2026-12-28) — Figma 목록 `645:757`·상세 `645:906` 값을 theme 토큰(`vars.*`)으로 옮김(새 색 없음)
// 🔗 협력 및 연결 — UserBadge.tsx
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

// 같은 모양에 색만 달라요. 초록(정상·사용 전), 빨강(정지), 회색(탈퇴·집사·사용됨), 주황(수호집사).
export const tone = styleVariants({
  positive: [badge, { background: color.bg.positiveWeak, color: color.fg.positiveContrast }],
  critical: [badge, { background: color.bg.criticalWeak, color: color.fg.criticalContrast }],
  neutral: [badge, { background: color.bg.neutralWeak, color: color.fg.neutral }],
  muted: [badge, { background: color.bg.neutralWeak, color: color.fg.neutralMuted }],
  brand: [badge, { background: color.bg.brandWeak, color: color.fg.brandContrast }],
});
