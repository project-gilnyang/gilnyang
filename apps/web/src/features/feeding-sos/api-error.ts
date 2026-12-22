// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 서버 오류 응답에서 code 꺼내기 (SOS)
// 📍 이 파일: apps/web/src/features/feeding-sos/api-error.ts
// 🔨 상태: 구현(2026-12-22) — B의 features/cats/api.ts `extractApiErrorCode`를 복사(care-logs에도 같은 복사본).
//    features끼리 import하지 않는 규칙 때문에 복사했어요. 리팩터링 때 공용으로 합칠 후보.
// ══════════════════════════════════════════════════════════════
import { isAxiosError } from 'axios';

/** 서버 오류 응답 `{ code, message }`의 code. 네트워크 오류 등으로 없으면 undefined. */
export function extractApiErrorCode(error: unknown): string | undefined {
  if (!isAxiosError<{ code?: unknown }>(error)) return undefined;
  const code = error.response?.data?.code;
  return typeof code === 'string' ? code : undefined;
}

/** 서버 오류 응답의 HTTP 상태. 네트워크 오류 등으로 없으면 undefined. (D 추가) */
export function extractApiStatus(error: unknown): number | undefined {
  if (!isAxiosError(error)) return undefined;
  return error.response?.status;
}
