// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCard 색 조합 · 크기 상수
// 📍 이 파일: packages/cat-card/src/components/CatCard/palette.ts
// 🔨 상태: 색 값은 theme 토큰 `vars.color.card.*`(Figma 카드 시안 값)에 있고, 여기서는 속성 · 금속 띠별로 묶어 그라데이션을 만든다.
//   .css.ts와 컴포넌트(인라인 배경)가 같이 쓰도록 일반 파일에 둔다. 값은 `var(--color-card-…)`라 인라인 스타일에서도 동작한다.
// ══════════════════════════════════════════════════════════════
import { vars } from '@gilnyang/theme';

import type { CatAttribute } from '../../types';

const CARD = vars.color.card;

/** 속성 코드 → 토큰 묶음 */
export const ATTRIBUTE_PALETTE = {
  SUN: CARD.sun,
  FOREST: CARD.forest,
  WATER: CARD.water,
  MOON: CARD.moon,
} satisfies Record<CatAttribute, unknown>;

export const ATTRIBUTES = Object.keys(ATTRIBUTE_PALETTE) as CatAttribute[];

/** 카드 바탕 그라데이션 */
export function attributeCardGradient(attribute: CatAttribute): string {
  const p = ATTRIBUTE_PALETTE[attribute];
  return `linear-gradient(180deg, ${p.from} 0%, ${p.to} 100%)`;
}

/** 본문 · 아트 창 기본 배경 (AI 배경이 없을 때) */
export function attributeGradient(attribute: CatAttribute): string {
  const p = ATTRIBUTE_PALETTE[attribute];
  return `linear-gradient(180deg, ${p.bodyTop} 0%, ${p.bodyMid} 55%, ${p.bodyBottom} 100%)`;
}

/** 금속 띠 (일반 = 은색, 레어 = 금색) */
function metalGradient(metal: typeof CARD.silver): string {
  return `linear-gradient(180deg, ${metal.stop1} 0%, ${metal.stop2} 45%, ${metal.stop3} 70%, ${metal.stop4} 100%)`;
}
export const METAL = {
  silver: { fill: metalGradient(CARD.silver), line: CARD.silver.line },
  gold: { fill: metalGradient(CARD.gold), line: CARD.gold.line },
} as const;

/** 이름 글자 크기: 기본 20px, 칸을 넘으면 16px로 한 번 줄임 (02 §6.10) */
export const NAME_FONT_SIZE = { large: 20, small: 16 } as const;

/** 레어 홀로그램 무지개 (처음 색으로 돌아와 흐를 때 끊기지 않게 한다) */
const H = CARD.holo;
export const HOLO_GRADIENT = `linear-gradient(125.6deg, ${H.stop1} 0%, ${H.stop2} 17.857%, ${H.stop3} 35.714%, ${H.stop4} 53.571%, ${H.stop5} 71.429%, ${H.stop1} 100%)`;
