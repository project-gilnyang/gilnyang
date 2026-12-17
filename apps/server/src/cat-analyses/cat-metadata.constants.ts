// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 모색 13종·속성 매핑 및 계절 판별 규칙
// 📍 이 파일: apps/server/src/cat-analyses/cat-metadata.constants.ts
// 🔨 상태: 스파이크(lib/coats.mjs, lib/season.mjs) 기반 구현 완료.
// 🔗 협력 및 연결 — gemini-vision.client.ts, gemini-image.client.ts, cats.service.ts.
// 📚 근거 — 02 §6.4·§6.6.
// ══════════════════════════════════════════════════════════════

import { CAT_ATTRIBUTE, type CatAttribute } from '../cats/dto/post-cats.dto.js';

export type Season = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';
export type TimeOfDay = 'DAY' | 'EVENING' | 'NIGHT' | 'UNKNOWN';
export type PlaceType =
  | 'ALLEY'
  | 'PARKING_LOT'
  | 'PARK'
  | 'FLOWERBED'
  | 'ROOFTOP_WALL'
  | 'WATERSIDE'
  | 'STOREFRONT'
  | 'STAIRS'
  | 'INDOOR'
  | 'OTHER'
  | 'UNKNOWN';

export interface CoatDefinition {
  code: string;
  ko: string;
  attr: CatAttribute;
}

export const COATS: readonly CoatDefinition[] = [
  { code: 'CHEESE', ko: '치즈 (노랑 줄무늬)', attr: CAT_ATTRIBUTE.SUN },
  { code: 'MACKEREL', ko: '고등어 (짙은 줄무늬)', attr: CAT_ATTRIBUTE.FOREST },
  { code: 'GRAY_TABBY', ko: '회색 줄무늬 (은빛·연회색)', attr: CAT_ATTRIBUTE.WATER },
  { code: 'TUXEDO', ko: '턱시도 (검정 바탕 + 배·발 하양)', attr: CAT_ATTRIBUTE.MOON },
  { code: 'COW', ko: '젖소 (하양 바탕 + 검정 얼룩)', attr: CAT_ATTRIBUTE.WATER },
  { code: 'CALICO', ko: '삼색이 (하양·검정·노랑)', attr: CAT_ATTRIBUTE.SUN },
  { code: 'TORTOISE', ko: '카오스 (검정·노랑 불규칙)', attr: CAT_ATTRIBUTE.FOREST },
  { code: 'PASTEL_CALICO', ko: '파스텔 삼색 (연회색·크림·하양)', attr: CAT_ATTRIBUTE.WATER },
  { code: 'ALL_BLACK', ko: '올블랙', attr: CAT_ATTRIBUTE.MOON },
  { code: 'ALL_WHITE', ko: '올화이트', attr: CAT_ATTRIBUTE.WATER },
  { code: 'CREAM', ko: '크림·베이지', attr: CAT_ATTRIBUTE.SUN },
  { code: 'GRAY', ko: '그레이 (전체 진회색)', attr: CAT_ATTRIBUTE.MOON },
  { code: 'POINT', ko: '포인트 (얼굴·귀·꼬리만 짙은 색)', attr: CAT_ATTRIBUTE.MOON },
] as const;

export const COAT_CODES = COATS.map((c) => c.code);

export function resolveCoatAttribute(coatCode: string | null | undefined): CatAttribute | null {
  if (!coatCode) return null;
  return COATS.find((c) => c.code === coatCode)?.attr ?? null;
}

/** 한국 기준 월 → 계절 (3~5 봄 · 6~8 여름 · 9~11 가을 · 12~2 겨울) */
export function seasonOfMonth(month: number): Season {
  if (month >= 3 && month <= 5) return 'SPRING';
  if (month >= 6 && month <= 8) return 'SUMMER';
  if (month >= 9 && month <= 11) return 'AUTUMN';
  return 'WINTER';
}

/** Date → 한국 시간(UTC+9) 기준 월 1~12 */
export function kstMonth(date: Date): number {
  return new Date(date.getTime() + 9 * 3600_000).getUTCMonth() + 1;
}

/**
 * 계절 결정 순서 (02 §6.4):
 * ① AI가 사진에서 본 계절 → ② 프론트가 보낸 촬영 월(takenMonth) → ③ 등록한 월(서버 KST 시각)
 */
export function resolveSeason(params: {
  aiSeason?: Season | 'UNKNOWN' | null;
  takenMonth?: number | null;
  registeredAt?: Date;
}): Season {
  if (params.aiSeason && params.aiSeason !== 'UNKNOWN') {
    return params.aiSeason;
  }
  if (params.takenMonth && params.takenMonth >= 1 && params.takenMonth <= 12) {
    return seasonOfMonth(params.takenMonth);
  }
  return seasonOfMonth(kstMonth(params.registeredAt ?? new Date()));
}
