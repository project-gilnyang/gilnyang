// ══════════════════════════════════════════════════════════════
// 👤 담당: C — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/map/components/CatListSheet.css.ts
// 🔨 상태: 1단계 구현. Figma ② 하단 시트 치수 기준. 높이는 vaul 단계(106 · 261 · 전체)가 정한다.
// 🔗 협력 및 연결 — CatListSheet.tsx. 지도 위 버튼은 MapPage.css.ts가 단계에 맞춰 옮기고 숨긴다.
// 📚 근거 — 00 §4.1 색 · 간격. TabBar(z 10, 아래 76px)가 덮으므로 시트는 z 5, 목록 끝에 여백을 둔다.
//
// 레어 배지는 카드 홀로그램 색(vars.color.card.holo)을 쓴다 (새 색 추가 금지).

import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

const HOLO = vars.color.card.holo;

// body에 붙으므로(Portal) 앱 폭 440px로 가운데 맞춘다. TabBar(z 10)보다 아래.
export const sheet = style({
  position: 'fixed',
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 5,
  display: 'flex',
  flexDirection: 'column',
  maxWidth: 440,
  height: '100%',
  margin: '0 auto',
  outline: 'none',
  borderRadius: `${vars.radius.r6} ${vars.radius.r6} 0 0`,
  background: vars.color.bg.layerDefault,
  boxShadow: '0 -4px 16px #0000001a',
});

export const visuallyHidden = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

// 접힘에서 보이는 30px 전체가 누르고 끌 수 있는 영역.
export const handle = style({
  position: 'relative',
  display: 'flex',
  flexShrink: 0,
  justifyContent: 'center',
  width: '100%',
  height: 30,
  paddingTop: 10,
  border: 'none',
  background: 'transparent',
  cursor: 'grab',
  touchAction: 'none',
});

export const handleBar = style({
  width: 40,
  height: 4,
  borderRadius: 2,
  background: vars.color.bg.neutralWeak,
});

// 펼침에서만 안에서 스크롤한다. 접힘에서는 반투명한 TabBar 뒤로 비치지 않게 숨긴다.
export const list = recipe({
  base: {
    flex: 1,
    minHeight: 0,
    margin: 0,
    padding: '0 0 84px',
    listStyle: 'none',
  },
  variants: {
    stage: {
      collapsed: { visibility: 'hidden' },
      default: { overflow: 'hidden' },
      full: { overflowY: 'auto' },
    },
  },
});

export const row = style({
  position: 'relative',
  display: 'flex',
  gap: 10,
  padding: '8px 16px 14px',
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.color.bg.neutralWeak}` },
  },
});

// 줄 전체를 덮는 투명한 버튼 (button 안에 div · p를 넣지 않으려고).
export const rowButton = style({
  position: 'absolute',
  inset: 0,
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
});

export const thumbnail = style({
  flexShrink: 0,
  width: 72,
  height: 72,
  overflow: 'hidden',
  borderRadius: vars.radius.r3,
});

export const text = style({ minWidth: 0, flex: 1 });

export const badges = style({ display: 'flex', gap: 4 });

export const badge = recipe({
  base: {
    padding: '1px 8px',
    borderRadius: vars.radius.r1_5,
    fontSize: 12,
    fontWeight: 700,
    lineHeight: '18px',
    color: vars.color.fg.neutral,
  },
  variants: {
    tone: {
      rare: {
        backgroundImage: `linear-gradient(90deg, ${HOLO.stop1}, ${HOLO.stop2}, ${HOLO.stop3}, ${HOLO.stop4}, ${HOLO.stop5})`,
      },
      attribute: { background: vars.color.bg.warningWeak },
      tnr: { background: vars.color.bg.neutralWeak },
    },
  },
});

const oneLine = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const name = style([
  oneLine,
  {
    margin: '4px 0 0',
    fontSize: 16,
    fontWeight: 700,
    lineHeight: '22px',
    color: vars.color.fg.neutral,
  },
]);

export const note = style([
  oneLine,
  {
    margin: '2px 0 0',
    fontSize: 13,
    lineHeight: '18px',
    color: vars.color.fg.neutralMuted,
  },
]);
