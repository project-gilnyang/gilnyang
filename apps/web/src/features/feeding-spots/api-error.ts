// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 서버 오류 응답의 HTTP 상태
// 📍 이 파일: apps/web/src/features/feeding-spots/api-error.ts
// 🔨 상태: 구현(2026-12-24)
// 📚 근거 — 03 §6.4 · §6.9, Figma ⑥ ~ ⑩-2 · ㉞ (83:2 · 83:29 · 83:56 · 83:106 · 156:230 · 662:720)
// ══════════════════════════════════════════════════════════════
import { isAxiosError } from 'axios';

/** 네트워크 오류 등으로 상태가 없으면 undefined. (features끼리 import하지 않아 따로 둬요) */
export function extractApiStatus(error: unknown): number | undefined {
  if (!isAxiosError(error)) return undefined;
  return error.response?.status;
}
