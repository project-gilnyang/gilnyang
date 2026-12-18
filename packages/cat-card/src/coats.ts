// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 모색 13종 · 속성 표시용 표
// 📍 이 파일: packages/cat-card/src/coats.ts
// 🔨 상태: Figma 모색 표(`127:339`) 기준. 코드 · 속성은 서버 `apps/server/src/cat-analyses/cat-metadata.constants.ts`의
//   `COATS`와 같아야 한다. X4(모색 표 `packages/shared` 공유)가 정해지기 전까지 두 곳에 둔다 — 바꿀 때 둘 다 고친다.
// 📚 근거 — 02 §6.4 · §6.10, 00 §6.5(`cat-card`는 `ui` · `theme`만 import).
// ══════════════════════════════════════════════════════════════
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

export const COAT_DISPLAYS: readonly CoatDisplay[] = [
  { code: 'CHEESE', emoji: '🧡', name: '치즈', description: '노랑 줄무늬', attribute: 'SUN' },
  {
    code: 'MACKEREL',
    emoji: '🐟',
    name: '고등어',
    description: '짙은 줄무늬',
    attribute: 'FOREST',
  },
  {
    code: 'GRAY_TABBY',
    emoji: '🩶',
    name: '회색 줄무늬',
    description: '은빛·연회색 줄무늬',
    attribute: 'WATER',
  },
  {
    code: 'TUXEDO',
    emoji: '🤵',
    name: '턱시도',
    description: '검정 바탕 + 배·발 하양',
    attribute: 'MOON',
  },
  {
    code: 'COW',
    emoji: '🐄',
    name: '젖소',
    description: '하양 바탕 + 검정 얼룩',
    attribute: 'WATER',
  },
  { code: 'CALICO', emoji: '🎨', name: '삼색이', description: '하양·검정·노랑', attribute: 'SUN' },
  {
    code: 'TORTOISE',
    emoji: '🌀',
    name: '카오스',
    description: '검정·노랑 불규칙 섞임',
    attribute: 'FOREST',
  },
  {
    code: 'PASTEL_CALICO',
    emoji: '🌸',
    name: '파스텔 삼색',
    description: '연회색·크림·하양',
    attribute: 'WATER',
  },
  { code: 'ALL_BLACK', emoji: '🐈‍⬛', name: '올블랙', description: '전체 검정', attribute: 'MOON' },
  {
    code: 'ALL_WHITE',
    emoji: '🤍',
    name: '올화이트',
    description: '전체 하양',
    attribute: 'WATER',
  },
  {
    code: 'CREAM',
    emoji: '🍦',
    name: '크림·베이지',
    description: '연한 노랑 단색',
    attribute: 'SUN',
  },
  { code: 'GRAY', emoji: '🐺', name: '그레이', description: '전체 진회색', attribute: 'MOON' },
  {
    code: 'POINT',
    emoji: '🎭',
    name: '포인트',
    description: '얼굴·귀·꼬리만 짙은 색',
    attribute: 'MOON',
  },
] as const;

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
