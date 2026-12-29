// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 상세 스타일
// 📍 이 파일: apps/admin/src/features/contents/components/ContentDetail.css.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ContentDetail*.tsx, CatContentDetail.tsx, SpotContentDetail.tsx, ContentManageCard.tsx
// ══════════════════════════════════════════════════════════════
// Figma `655:688` · `655:801` 값을 theme 토큰으로 옮겼다(새 색 없음). 1440 화면 기준이며 좁아지면 한 줄로 쌓는다.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const { color, radius, dimension: space } = vars;

const columns = {
  display: 'grid',
  gap: space.x6,
  alignItems: 'start',
} as const;

export const catColumns = style({
  ...columns,
  gridTemplateColumns: '340px minmax(0, 452px) minmax(0, 280px)',
  '@media': { 'screen and (max-width: 1279px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const spotColumns = style({
  ...columns,
  gridTemplateColumns: 'minmax(0, 615px) minmax(0, 478px)',
  '@media': { 'screen and (max-width: 1023px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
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
  gap: space.x4,
  boxSizing: 'border-box',
  minWidth: 0,
  padding: space.x6,
  background: color.bg.layerDefault,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r4,
  overflowWrap: 'anywhere',
});

export const panelTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '22px',
  color: color.fg.neutral,
});

// 공용 카드(358×500)를 시안 크기에 맞게 0.8배로 줄여 보여 준다.
export const cardFrame = style({ width: 286.4, height: 400, alignSelf: 'center' });
export const cardScale = style({
  width: 358,
  transform: 'scale(0.8)',
  transformOrigin: 'top left',
});

export const crumb = style({
  display: 'flex',
  gap: space.x1,
  margin: 0,
  fontSize: 15,
  lineHeight: '18px',
  color: color.fg.neutralMuted,
});
export const crumbLink = style({ ':hover': { textDecoration: 'underline' } });

export const rows = style({ display: 'flex', flexDirection: 'column', margin: 0 });

export const row = style({
  display: 'grid',
  gridTemplateColumns: '108px minmax(0, 1fr)',
  alignItems: 'center',
  gap: space.x4,
  minHeight: 49,
  borderBottom: `1px solid ${color.bg.neutralWeakPressed}`,
  selectors: { '&:last-child': { borderBottom: 'none' } },
});

export const rowLabel = style({ margin: 0, fontSize: 14, color: color.fg.neutralMuted });

export const rowValue = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: space.x1,
  margin: 0,
  fontSize: 15,
  lineHeight: '22px',
  color: color.fg.neutral,
});

export const inlineLink = style({
  color: color.fg.neutral,
  ':hover': { textDecoration: 'underline' },
});

export const description = style({
  margin: 0,
  fontSize: 14,
  lineHeight: '22px',
  color: color.fg.neutralMuted,
});

export const photos = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: space.x3,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const photo = style({
  display: 'block',
  width: '100%',
  aspectRatio: '1',
  overflow: 'hidden',
  borderRadius: radius.r3,
});

export const address = style({ margin: 0, fontSize: 15, color: color.fg.neutral });

export const map = style({ height: 180, overflow: 'hidden', borderRadius: radius.r3 });

export const notFound = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: space.x4,
});
