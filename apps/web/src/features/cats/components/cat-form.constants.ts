// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록(㉝) · 수정(㉝-1) 공용 폼 상수 · 헬퍼 (속성 이름은 상세 ⑤도 사용)
// 📍 이 파일: apps/web/src/features/cats/components/cat-form.constants.ts
// ══════════════════════════════════════════════════════════════
import {
  ATTRIBUTE_DISPLAYS,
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

/** 속성 이름 (예: 🌿 풀숲). 이름은 카드와 같은 표를 쓴다. */
export function formatAttribute(attribute: CatAttribute): string {
  const { emoji, label } = ATTRIBUTE_DISPLAYS[attribute];
  return `${emoji} ${label}`;
}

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
