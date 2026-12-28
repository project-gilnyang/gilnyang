// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세 스타일
// 📍 이 파일: apps/admin/src/features/users/components/UserDetail.css.ts
// 🔨 상태: 구현(2026-12-28) — Figma 상세 `645:906`·탈퇴 상세 `653:730` 값을 theme 토큰(`vars.*`)으로 옮김(새 색 없음)
// 🔗 협력 및 연결 — UserDetail.tsx, UserAccountCard.tsx, UserInviteCodes.tsx, UserDetailPage.tsx
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const { color, radius, dimension: space } = vars;

// ── 두 칸(왼쪽 기본 정보 · 오른쪽 계정 관리·초대 코드) ───────────────
export const columns = style({
  display: 'grid',
  // 시안은 1440 화면 기준(640 + 456)이에요. 좁아지면 minmax(0, …)로 같이 줄어요.
  gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 456px)',
  gap: space.x6, // 24
  alignItems: 'start',
});

export const stack = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x6,
  minWidth: 0,
});

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x4, // 16
  boxSizing: 'border-box',
  padding: space.x6, // 24
  background: color.bg.layerDefault,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r4, // 16
  overflowWrap: 'anywhere',
});

export const panelHeader = style({
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
});

export const panelTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '22px',
  color: color.fg.neutral,
});

export const panelMeta = style({ fontSize: 14, color: color.fg.neutralMuted });

// ── 머리말·이동 경로 ─────────────────────────────────────────
export const crumb = style({
  display: 'flex',
  gap: space.x1,
  margin: 0,
  fontSize: 15,
  lineHeight: '18px',
  color: color.fg.neutralMuted,
});

export const crumbLink = style({ ':hover': { textDecoration: 'underline' } });

// ── 기본 정보 표 ──────────────────────────────────────────────
export const rows = style({ display: 'flex', flexDirection: 'column', margin: 0 });

export const row = style({
  display: 'grid',
  gridTemplateColumns: '120px minmax(0, 1fr)',
  alignItems: 'center',
  gap: space.x4,
  minHeight: 49,
  borderBottom: `1px solid ${color.bg.neutralWeakPressed}`,
  selectors: { '&:last-child': { borderBottom: 'none' } },
});

export const rowLabel = style({
  margin: 0,
  fontSize: 14,
  lineHeight: '17px',
  color: color.fg.neutralMuted,
});

export const rowValue = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: space.x2,
  margin: 0,
  fontSize: 15,
  lineHeight: '22px',
  color: color.fg.neutral,
});

/** `- (탈퇴 때 해제)`처럼 값이 없는 칸 */
export const rowEmpty = style({ color: color.fg.placeholder });

export const inlineLink = style({
  fontSize: 14,
  color: color.fg.informativeContrast,
  ':hover': { textDecoration: 'underline' },
});

// ── 계정 관리 ─────────────────────────────────────────────────
export const description = style({
  margin: 0,
  fontSize: 14,
  lineHeight: '22px',
  color: color.fg.neutralMuted,
});

// ── 초대 코드 ─────────────────────────────────────────────────
export const codeList = style({ display: 'flex', flexDirection: 'column', margin: 0, padding: 0 });

export const codeItem = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space.x3,
  padding: `${space.x3} 0`,
  borderBottom: `1px solid ${color.bg.neutralWeakPressed}`,
  listStyle: 'none',
});

export const codeText = style({ display: 'grid', gap: space.x0_5 });
export const code = style({ fontSize: 16, fontWeight: 500, lineHeight: '19px' });
export const codeDates = style({ fontSize: 12, lineHeight: '14px', color: color.fg.neutralMuted });

export const footnote = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '18px',
  color: color.fg.neutralMuted,
});

// ── 찾을 수 없음 ──────────────────────────────────────────────
export const notFound = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: space.x4,
});
