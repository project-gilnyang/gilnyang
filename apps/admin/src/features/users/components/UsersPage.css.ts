// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 목록 스타일
// 📍 이 파일: apps/admin/src/features/users/components/UsersPage.css.ts
// 🔨 상태: 구현(2026-12-28) — Figma 목록 `645:757` 값을 theme 토큰(`vars.*`)으로 옮김(새 색 없음)
// 🔗 협력 및 연결 — UsersPage.tsx. 표 본체·페이지 이동은 E의 공통 표를 그대로 써요.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const { color, radius, dimension: space } = vars;

export const header = style({
  display: 'grid',
  gap: space.x1_5, // 6
  minHeight: 56,
  marginBottom: space.x10, // 40
  overflowWrap: 'anywhere',
});

export const title = style({ margin: 0, fontSize: 26, fontWeight: 700, lineHeight: '31px' });

export const subtitle = style({
  margin: 0,
  fontSize: 15,
  lineHeight: '18px',
  color: color.fg.neutralMuted,
});

// ── 필터(역할·상태)와 검색 ──────────────────────────────────────
export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space.x4,
  marginBottom: space.x4, // 16
});

export const filters = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: space.x4,
});

export const group = style({ display: 'flex', alignItems: 'center', gap: space.x2 });

export const groupLabel = style({
  marginRight: space.x1,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '17px',
  color: color.fg.neutral,
});

export const divider = style({
  width: 1,
  height: 24,
  background: color.stroke.neutralWeak,
});

export const chip = style({
  height: 34,
  padding: `0 ${space.x4}`,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r6,
  background: color.bg.layerDefault,
  color: color.fg.neutralMuted,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '17px',
  cursor: 'pointer',
  ':hover': { background: color.bg.neutralMuted },
  ':focus-visible': { outline: `2px solid ${color.stroke.focusRing}`, outlineOffset: 2 },
});

// 고른 칩은 주황 테두리·글자(18px 미만 주황 글자는 Bold + brandContrast, 정책 00 §4.1)
export const chipSelected = style({
  borderColor: color.stroke.brandSolid,
  background: color.bg.brandWeak,
  color: color.fg.brandContrast,
  fontWeight: 700,
  ':hover': { background: color.bg.brandWeakPressed },
});

export const search = style({
  width: 280,
  height: 40,
  padding: `0 ${space.x3_5}`,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r2_5,
  background: color.bg.layerDefault,
  fontSize: 14,
  lineHeight: '17px',
  '::placeholder': { color: color.fg.placeholder },
  ':focus': { borderColor: color.stroke.neutralContrast },
});

// ── 표 안의 글자 ───────────────────────────────────────────────
export const withdrawnText = style({ color: color.fg.neutralSubtle });

export const viewLink = style({
  color: color.fg.neutralMuted,
  fontSize: 14,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  ':hover': { textDecoration: 'underline' },
});
