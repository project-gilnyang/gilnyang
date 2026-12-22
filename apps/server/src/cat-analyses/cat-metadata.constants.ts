// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 모색 13종·속성 매핑 및 계절 판별 규칙
// 📍 이 파일: apps/server/src/cat-analyses/cat-metadata.constants.ts
// 🔨 상태: 스파이크(lib/coats.mjs, lib/season.mjs) 기반 구현 완료.
// 🔗 협력 및 연결 — gemini-vision.client.ts, gemini-image.client.ts, cats.service.ts.
// 📚 근거 — 02 §6.4·§6.6.
// ══════════════════════════════════════════════════════════════

import {
  CAT_COATS,
  CAT_COAT_CODES,
  resolveCoatAttribute as resolveSharedCoatAttribute,
} from '@gilnyang/shared';

import type { CatAttribute } from '../cats/dto/post-cats.dto.js';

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

export const COATS: readonly CoatDefinition[] = CAT_COATS.map(({ code, ko, attribute }) => ({
  code,
  ko,
  attr: attribute as CatAttribute,
}));

export const COAT_CODES: readonly string[] = CAT_COAT_CODES;

export function resolveCoatAttribute(coatCode: string | null | undefined): CatAttribute | null {
  return resolveSharedCoatAttribute(coatCode) as CatAttribute | null;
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
