// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일 (알림함 `MY9`·`MY10`)
// 📍 이 파일: apps/web/src/features/notifications/components/NotificationsPage.css.ts
// 🔨 상태: 구현(2026-12-30) — Figma `MY9` 351:561 · `MY10` 351:595 값. 새 색 없음.
//    행 크기·아이콘 원·점은 E의 공지 목록(`NoticesPage.css.ts`)과 같게 맞췄어요(탭을 바꿔도 모양이 같도록).
//    안 읽음 아이콘 원 색은 시안 색에 가장 가까운 기존 `bg.*Weak` 토큰이에요(사용자 승인, 정책 미개정).
// 🔗 협력 및 연결 — NotificationsPage.tsx · NotificationRow.tsx
// ══════════════════════════════════════════════════════════════
import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const { color, radius, dimension: s } = vars;

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: color.bg.layerDefault,
  color: color.fg.neutral,
});

/* ───────── 머리말 ───────── */

export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
});

export const backButton = style({
  position: 'absolute',
  left: 12,
  display: 'flex',
  padding: 0,
  border: 'none',
  background: 'none',
  color: color.fg.neutral,
  cursor: 'pointer',
});

export const backIcon = style({ width: 28, height: 28 });

export const title = style({ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: '22px' });

/* ───────── 탭 ───────── */

export const tabs = style({
  position: 'relative',
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  height: 48,
  borderBottom: `1px solid ${color.bg.neutralWeak}`,
});

export const tab = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
  border: 'none',
  background: 'none',
  fontSize: 16,
  fontWeight: 500,
  lineHeight: '19px',
  color: color.fg.neutralMuted,
  cursor: 'pointer',
  selectors: {
    '&[aria-selected="true"]': { fontWeight: 700, color: color.fg.neutral },
  },
});

/**
 * 활성 탭 아래 2px 막대예요(아래 1px 선 위에 겹쳐요). 탭마다 만들지 않고 하나만 두고,
 * 탭을 바꾸면 옆으로 미끄러져 움직여요(움직임 줄이기 설정이면 바로 바뀌어요).
 */
export const tabIndicator = style({
  position: 'absolute',
  left: 0,
  bottom: -1,
  width: '50%',
  height: 2,
  background: color.fg.neutral,
  pointerEvents: 'none',
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: 'transform 0.1s ease',
    },
  },
});

/** 두 번째 탭(공지)이 선택됐을 때 막대를 한 칸(자기 너비만큼) 옮겨요. */
export const tabIndicatorSecond = style({ transform: 'translateX(100%)' });

/** 탭 글자 오른쪽 위의 6px 점(안 읽은 알림이 있을 때) */
export const tabLabel = style({ position: 'relative' });

export const tabDot = style({
  position: 'absolute',
  top: 2,
  right: -8,
  width: 6,
  height: 6,
  borderRadius: radius.full,
  background: color.bg.brandSolid,
});

/* ───────── 활동 알림 행 ───────── */

export const list = style({ listStyle: 'none', margin: 0, paddingInline: s.x4 });

export const row = style({
  display: 'grid',
  gridTemplateColumns: '40px minmax(0,1fr) 16px',
  alignItems: 'center',
  gap: s.x3,
  width: '100%',
  minHeight: 76,
  paddingBlock: s.x4,
  paddingInline: 0,
  border: 'none',
  borderBottom: `1px solid ${color.bg.neutralWeak}`,
  background: 'none',
  textAlign: 'left',
  font: 'inherit',
  color: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&:disabled': { cursor: 'default' },
    // 누르는 동안 살짝 작아져요. transform은 자리를 차지하지 않아서 이웃한 줄은 움직이지 않아요.
    '&:active:not(:disabled)': { transform: 'scale(0.97)' },
  },
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: 'transform 0.12s ease',
    },
  },
});

export const icon = styleVariants({
  read: { background: color.bg.neutralWeak },
  brand: { background: color.bg.brandWeak },
  positive: { background: color.bg.positiveWeak },
  critical: { background: color.bg.criticalWeak },
  warning: { background: color.bg.warningWeak },
  informative: { background: color.bg.informativeWeak },
});

export const iconBase = style({
  display: 'grid',
  placeItems: 'center',
  height: 40,
  borderRadius: radius.full,
  fontSize: 20,
});

export const text = style({
  display: 'grid',
  gap: s.x1_5,
  fontSize: 15,
  lineHeight: '18px',
  overflowWrap: 'anywhere',
});

export const sub = style({ fontSize: 13, lineHeight: '16px', color: color.fg.neutralMuted });

export const dot = style({
  width: 8,
  height: 8,
  borderRadius: radius.full,
  background: color.bg.brandSolid,
});

/* ───────── 빈 화면 `MY10` · 불러오는 중 ───────── */

export const empty = style({
  display: 'grid',
  justifyItems: 'center',
  gap: s.x5,
  paddingTop: 'min(24dvh,226px)',
});

export const bell = style({ fontSize: 56, lineHeight: 1 });

export const loading = style({ paddingInline: s.x4 });

export const sentinel = style({ height: 1 });

globalStyle(`${empty} > div`, { paddingBlock: 0 });
globalStyle(`${empty} > div > p:first-child`, { fontSize: 18 });
