// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 카드 발급 API 호출 (㉝)
// 📍 이 파일: apps/web/src/features/cats/api.ts
// 🔨 상태: 공용 `axiosInstance`(@gilnyang/api) 사용.
//   (orval 생성 타입 `PostCatsDto`·`PostCatsResponseDto`의 nullable 문자열이 `{ [key: string]: unknown } | null`로 생성되어
//    Swagger DTO 보완 전까지는 아래 엄격 타입을 유지한다.)
// 📚 근거 — 02 §6.6 · §6.7 · §8, 06 API.
//   POST /api/v1/cats | 도감 카드 발급 (`isFieldVerified`는 서버가 분석 작업에서 읽으므로 보내지 않음)
// ══════════════════════════════════════════════════════════════
import { isAxiosError } from 'axios';

import { axiosInstance } from '@gilnyang/api';
import type { CatAttribute, EarCutStatus } from '@gilnyang/cat-card';

export interface CreateCatPayload {
  analysisId: string;
  name: string;
  coatCode: string;
  earCut: EarCutStatus;
  note: string | null;
  lat: number;
  lng: number;
  regionName: string;
  isEmergency: boolean;
}

export interface CreatedCat {
  id: number;
  catalogNo: number;
  name: string;
  coatCode: string;
  attribute: CatAttribute;
  earCut: EarCutStatus;
  note: string | null;
  regionName: string;
  isRare: boolean;
  isFieldVerified: boolean;
  cutoutImageUrl: string;
  artBgUrl: string | null;
  bodyBgUrl: string | null;
  createdAt: string;
}

export async function createCat(payload: CreateCatPayload): Promise<CreatedCat> {
  const { data } = await axiosInstance.post<CreatedCat>('/api/v1/cats', payload);
  return data;
}

export function extractApiErrorCode(error: unknown): string | undefined {
  if (!isAxiosError<{ code?: unknown }>(error)) {
    return undefined;
  }
  const code = error.response?.data?.code;
  return typeof code === 'string' ? code : undefined;
}
