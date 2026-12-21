// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록(㉝) · 수정(㉝-1) 공용 폼 상수 · 헬퍼
// 📍 이 파일: apps/web/src/features/cats/components/cat-form.constants.ts
// ══════════════════════════════════════════════════════════════
import {
  COAT_DISPLAYS,
  type CatAttribute,
  type CoatDisplay,
  type EarCutStatus,
} from '@gilnyang/cat-card';

export const COAT_GROUPS: ReadonlyArray<{ title: string; codes: readonly string[] }> = [
  { title: '줄무늬 계열', codes: ['CHEESE', 'MACKEREL', 'GRAY_TABBY'] },
  { title: '얼룩·삼색 계열', codes: ['TUXEDO', 'COW', 'CALICO', 'TORTOISE', 'PASTEL_CALICO'] },
  { title: '단색·포인트 계열', codes: ['ALL_BLACK', 'ALL_WHITE', 'CREAM', 'GRAY', 'POINT'] },
];

export const ATTRIBUTE_LABELS: Record<CatAttribute, string> = {
  SUN: '☀️ 햇살 속성',
  FOREST: '🌿 숲 속성',
  WATER: '💧 물 속성',
  MOON: '🌙 달 속성',
};

export const EAR_CUT_OPTIONS: ReadonlyArray<{ value: EarCutStatus; label: string }> = [
  { value: 'NONE', label: '😺 없음' },
  { value: 'YES', label: '✂️ 있음' },
  { value: 'UNKNOWN', label: '❓ 확인 불가' },
];

const graphemeSegmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

export function sliceGraphemes(text: string, max: number): string {
  const segments = Array.from(graphemeSegmenter.segment(text), (item) => item.segment);
  return segments.length <= max ? text : segments.slice(0, max).join('');
}

export function findCoatDisplay(code: string | null | undefined): CoatDisplay | undefined {
  if (!code) return undefined;
  return COAT_DISPLAYS.find((coat) => coat.code === code);
}
