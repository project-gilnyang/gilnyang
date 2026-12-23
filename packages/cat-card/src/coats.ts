// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 모색 13종 · 속성 표시용 표
// 📍 이 파일: packages/cat-card/src/coats.ts
// 🔨 상태: `@gilnyang/shared`의 `CAT_COATS` 단일 표(X4)를 그대로 표시용으로 내보낸다.
// 📚 근거 — 02 §6.4 · §6.6 · §6.10, 00 §6.5(`cat-card`는 `ui` · `theme` · `shared`만 import).
// ══════════════════════════════════════════════════════════════
import { CAT_COATS } from '@gilnyang/shared';

import type { CatAttribute } from './types';

export interface CoatDisplay {
  code: string;
  emoji: string;
  /** 짧은 이름 (예: 치즈) */
  name: string;
  /** 설명 (예: 노랑 줄무늬) */
  description: string;
  attribute: CatAttribute;
}

export const COAT_DISPLAYS: readonly CoatDisplay[] = CAT_COATS.map(
  ({ code, emoji, name, description, attribute }) => ({
    code,
    emoji,
    name,
    description,
    attribute,
  }),
);

export function findCoat(code: string): CoatDisplay | undefined {
  return COAT_DISPLAYS.find((coat) => coat.code === code);
}

export interface AttributeDisplay {
  emoji: string;
  /** 햇살 · 풀숲 · 물가 · 달빛 */
  label: string;
}

export const ATTRIBUTE_DISPLAYS: Record<CatAttribute, AttributeDisplay> = {
  SUN: { emoji: '☀️', label: '햇살' },
  FOREST: { emoji: '🌿', label: '풀숲' },
  WATER: { emoji: '💧', label: '물가' },
  MOON: { emoji: '🌙', label: '달빛' },
};
