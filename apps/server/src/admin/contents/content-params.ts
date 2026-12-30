// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 콘텐츠 관리(A6) 주소 값 검사
// 📍 이 파일: apps/server/src/admin/contents/content-params.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — contents.controller.ts
// 📚 근거 — 03 §8.2
// ══════════════════════════════════════════════════════════════
import { NotFoundException } from '@nestjs/common';

export const CONTENT_TYPES = ['cats', 'feeding-spots'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

/** 주소의 `:type`. 두 값이 아니면 없는 주소로 보고 404예요. */
export function parseContentType(value: string): ContentType {
  if (!(CONTENT_TYPES as readonly string[]).includes(value)) throw new NotFoundException();
  return value as ContentType;
}

/** 주소의 `:id`. 양의 정수가 아니거나 INT 범위를 넘으면 404예요. */
export function parseContentId(value: string): number {
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) throw new NotFoundException();
  return Number(value);
}
