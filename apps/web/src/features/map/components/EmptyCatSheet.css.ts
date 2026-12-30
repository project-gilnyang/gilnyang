// ══════════════════════════════════════════════════════════════
// 👤 담당: C — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/map/components/EmptyCatSheet.css.ts
// 🔨 상태: 구현. Figma ①-1 치수 기준. 높이는 vaul 단계(106 · 261)가 정한다.
// 🔗 협력 및 연결 — EmptyCatSheet.tsx. 시트 · 손잡이 스타일은 CatListSheet.css.
// 📚 근거 — 00 §4.1 색 · 간격.

import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

// 접힘에서는 반투명한 TabBar 뒤로 비치지 않게 숨긴다.
export const content = recipe({
  base: { textAlign: 'center' },
  variants: {
    stage: {
      collapsed: { visibility: 'hidden' },
      default: {},
    },
  },
});

// 손잡이 높이(30px)만큼 올려 시안의 이모지 위치(위에서 22px)를 지킨다.
export const emoji = style({ margin: '-8px 0 0', fontSize: 28, lineHeight: '34px' });

export const title = style({
  margin: '6px 0 0',
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});

export const body = style({
  margin: '4px 0 0',
  fontSize: 15,
  lineHeight: '20px',
  color: vars.color.fg.neutralMuted,
});

export const button = style({ margin: '12px 16px 0' });
