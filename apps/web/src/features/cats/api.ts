// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 카드 발급 API 호출 (㉝)
// 📍 이 파일: apps/web/src/features/cats/api.ts
// 🔨 상태: Orval 생성 함수 `postCats`(@gilnyang/api/user) 사용.
// 📚 근거 — 02 §6.6 · §6.7 · §8, 06 API.
//   POST /api/v1/cats | 도감 카드 발급 (`isFieldVerified`는 서버가 분석 작업에서 읽으므로 보내지 않음)
// ══════════════════════════════════════════════════════════════
import { isAxiosError } from 'axios';

import { postCats, type PostCatsDto, type PostCatsResponseDto } from '@gilnyang/api/user';

export type CreateCatPayload = PostCatsDto;
export type CreatedCat = PostCatsResponseDto;

export async function createCat(payload: CreateCatPayload): Promise<CreatedCat> {
  return postCats(payload);
}

export function extractApiErrorCode(error: unknown): string | undefined {
  if (!isAxiosError<{ code?: unknown }>(error)) {
    return undefined;
  }
  const code = error.response?.data?.code;
  return typeof code === 'string' ? code : undefined;
}
