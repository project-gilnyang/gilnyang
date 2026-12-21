// ══════════════════════════════════════════════════════════════
// 👤 담당: B (공용 배치: E) — 모색 13종 · 속성 4종 단일 정의 표 (X4)
// 📍 이 파일: packages/shared/src/constants/coats.constants.ts
// ⚠️ 주의: `ko` 문구는 Gemini Vision 프롬프트에 그대로 들어가므로 한 글자도 바꾸지 않는다.
// 📚 근거 — 00 X4, 02 §6.4 · §6.6 · §6.10.
// ══════════════════════════════════════════════════════════════

export type CatCoatAttribute = 'SUN' | 'FOREST' | 'WATER' | 'MOON';

export interface CatCoatEntry {
  code: string;
  /** Gemini Vision 프롬프트용 설명 — 임의 수정 금지 */
  ko: string;
  emoji: string;
  /** 카드·폼 표시용 짧은 이름 */
  name: string;
  /** 카드·폼 표시용 설명 */
  description: string;
  attribute: CatCoatAttribute;
}

export const CAT_COATS: readonly CatCoatEntry[] = [
  {
    code: 'CHEESE',
    ko: '치즈 (노랑 줄무늬)',
    emoji: '🧡',
    name: '치즈',
    description: '노랑 줄무늬',
    attribute: 'SUN',
  },
  {
    code: 'MACKEREL',
    ko: '고등어 (짙은 줄무늬)',
    emoji: '🐟',
    name: '고등어',
    description: '짙은 줄무늬',
    attribute: 'FOREST',
  },
  {
    code: 'GRAY_TABBY',
    ko: '회색 줄무늬 (은빛·연회색)',
    emoji: '🩶',
    name: '회색 줄무늬',
    description: '은빛·연회색 줄무늬',
    attribute: 'WATER',
  },
  {
    code: 'TUXEDO',
    ko: '턱시도 (검정 바탕 + 배·발 하양)',
    emoji: '🤵',
    name: '턱시도',
    description: '검정 바탕 + 배·발 하양',
    attribute: 'MOON',
  },
  {
    code: 'COW',
    ko: '젖소 (하양 바탕 + 검정 얼룩)',
    emoji: '🐄',
    name: '젖소',
    description: '하양 바탕 + 검정 얼룩',
    attribute: 'WATER',
  },
  {
    code: 'CALICO',
    ko: '삼색이 (하양·검정·노랑)',
    emoji: '🎨',
    name: '삼색이',
    description: '하양·검정·노랑',
    attribute: 'SUN',
  },
  {
    code: 'TORTOISE',
    ko: '카오스 (검정·노랑 불규칙)',
    emoji: '🌀',
    name: '카오스',
    description: '검정·노랑 불규칙 섞임',
    attribute: 'FOREST',
  },
  {
    code: 'PASTEL_CALICO',
    ko: '파스텔 삼색 (연회색·크림·하양)',
    emoji: '🌸',
    name: '파스텔 삼색',
    description: '연회색·크림·하양',
    attribute: 'WATER',
  },
  {
    code: 'ALL_BLACK',
    ko: '올블랙',
    emoji: '🐈‍⬛',
    name: '올블랙',
    description: '전체 검정',
    attribute: 'MOON',
  },
  {
    code: 'ALL_WHITE',
    ko: '올화이트',
    emoji: '🤍',
    name: '올화이트',
    description: '전체 하양',
    attribute: 'WATER',
  },
  {
    code: 'CREAM',
    ko: '크림·베이지',
    emoji: '🍦',
    name: '크림·베이지',
    description: '연한 노랑 단색',
    attribute: 'SUN',
  },
  {
    code: 'GRAY',
    ko: '그레이 (전체 진회색)',
    emoji: '🐺',
    name: '그레이',
    description: '전체 진회색',
    attribute: 'MOON',
  },
  {
    code: 'POINT',
    ko: '포인트 (얼굴·귀·꼬리만 짙은 색)',
    emoji: '🎭',
    name: '포인트',
    description: '얼굴·귀·꼬리만 짙은 색',
    attribute: 'MOON',
  },
] as const;

export const CAT_COAT_CODES: readonly string[] = CAT_COATS.map((coat) => coat.code);

export function resolveCoatAttribute(coatCode: string | null | undefined): CatCoatAttribute | null {
  if (!coatCode) return null;
  return CAT_COATS.find((coat) => coat.code === coatCode)?.attribute ?? null;
}
