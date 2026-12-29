// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 목록 스타일
// 📍 이 파일: apps/admin/src/features/contents/components/ContentsPage.css.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ContentsPage.tsx, AuthorFilterNotice.tsx, ContentDetail.tsx(머리말)
// ══════════════════════════════════════════════════════════════
// Figma `654:688` 값을 theme 토큰으로 옮겼다(새 색 없음). `A3` 목록 스타일과 같은 값이다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const { color, radius, dimension: space } = vars;

export const header = style({
  display: 'grid',
  gap: space.x1_5,
  minHeight: 56,
  marginBottom: space.x10,
  overflowWrap: 'anywhere',
});

export const title = style({ margin: 0, fontSize: 26, fontWeight: 700, lineHeight: '31px' });

export const subtitle = style({
  margin: 0,
  fontSize: 15,
  lineHeight: '18px',
  color: color.fg.neutralMuted,
});

export const tabs = style({
  display: 'flex',
  gap: space.x8,
  marginBottom: space.x4,
  borderBottom: `1px solid ${color.stroke.neutralWeak}`,
});

export const tab = style({
  padding: `0 0 ${space.x3}`,
  borderBottom: '2px solid transparent',
  fontSize: 16,
  fontWeight: 500,
  color: color.fg.neutralMuted,
  ':focus-visible': { outline: `2px solid ${color.stroke.focusRing}`, outlineOffset: 2 },
});

export const tabSelected = style({
  borderBottomColor: color.stroke.neutralContrast,
  color: color.fg.neutral,
  fontWeight: 700,
});

export const authorNotice = style({
  display: 'flex',
  gap: space.x1_5,
  margin: `0 0 ${space.x4}`,
  fontSize: 14,
  color: color.fg.neutral,
});

export const authorClear = style({
  color: color.fg.informativeContrast,
  ':hover': { textDecoration: 'underline' },
});

export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: space.x4,
  marginBottom: space.x4,
});

export const group = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: space.x2,
});

export const groupLabel = style({
  marginRight: space.x1,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '17px',
  color: color.fg.neutral,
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

export const nameCell = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.x3,
  overflowWrap: 'anywhere',
});

export const thumbnail = style({
  flexShrink: 0,
  width: 40,
  height: 40,
  overflow: 'hidden',
  borderRadius: radius.r2,
});

export const mutedText = style({ color: color.fg.neutralSubtle });

export const viewLink = style({
  color: color.fg.neutralMuted,
  fontSize: 14,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  ':hover': { textDecoration: 'underline' },
});
