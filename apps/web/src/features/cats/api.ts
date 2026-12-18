// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 카드 발급 API 호출 (㉝)
// 📍 이 파일: apps/web/src/features/cats/api.ts
// 🔨 상태: A의 axios 인스턴스(packages/api)가 아직 없어 web의 axios로 직접 부른다.
//   TODO(A): 공용 인스턴스가 생기면 그것으로 바꾼다(그전까지 401 갱신 · 503 · 정지 공통 처리 없음).
//   타입은 서버 DTO(apps/server/src/cats/dto/post-cats.dto.ts)와 같게 손으로 맞췄다.
// 📚 근거 — 02 §6.6 · §6.7 · §8, 06 API.
//   POST /api/v1/cats | 도감 카드 발급 (`isFieldVerified`는 서버가 분석 작업에서 읽으므로 보내지 않음)
// ══════════════════════════════════════════════════════════════
import axios, { isAxiosError } from 'axios';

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
  const { data } = await axios.post<CreatedCat>('/api/v1/cats', payload, {
    withCredentials: true,
  });
  return data;
}

export function extractApiErrorCode(error: unknown): string | undefined {
  if (!isAxiosError<{ code?: unknown }>(error)) {
    return undefined;
  }
  const code = error.response?.data?.code;
  return typeof code === 'string' ? code : undefined;
}
