// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 서버 오류 응답에서 code · message 꺼내기 (승급)
// 📍 이 파일: apps/web/src/features/guardian/api-error.ts
// 🔨 상태: 구현(2026-12-24) — feeding-sos/api-error.ts와 같은 내용에 message 꺼내기를 더했어요(상태 꺼내기는 위저드 Step 0용).
//    features끼리 import하지 않는 규칙 때문에 복사했어요. 리팩터링 때 공용으로 합칠 후보.
// ══════════════════════════════════════════════════════════════
import { isAxiosError } from 'axios';

/** 서버 오류 응답 `{ code, message }`의 code. 네트워크 오류 등으로 없으면 undefined. */
export function extractApiErrorCode(error: unknown): string | undefined {
  if (!isAxiosError<{ code?: unknown }>(error)) return undefined;
  const code = error.response?.data?.code;
  return typeof code === 'string' ? code : undefined;
}

/** 서버 오류 응답의 HTTP 상태. 네트워크 오류 등으로 없으면 undefined. */
export function extractApiStatus(error: unknown): number | undefined {
  if (!isAxiosError(error)) return undefined;
  return error.response?.status;
}

/** 서버 오류 응답의 message. 없으면 undefined (화면이 기본 문구를 써요). */
export function extractApiErrorMessage(error: unknown): string | undefined {
  if (!isAxiosError<{ message?: unknown }>(error)) return undefined;
  const message = error.response?.data?.message;
  return typeof message === 'string' && message.length > 0 ? message : undefined;
}
