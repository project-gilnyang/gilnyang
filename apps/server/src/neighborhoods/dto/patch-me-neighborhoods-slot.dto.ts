// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/neighborhoods/dto/patch-me-neighborhoods-slot.dto.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — neighborhoods.controller.ts, post-me-neighborhoods.dto.ts
// 📚 근거 — 03 §6.11 · §8, 06 API, ERD user_neighborhoods.
//
// PATCH /api/v1/me/neighborhoods/:slot | 가드 M, A, G, S | 동네 바꾸기 (14일 안이면 400)
// ══════════════════════════════════════════════════════════════

import { PostMeNeighborhoodsDto } from './post-me-neighborhoods.dto.js';

/** 바꿀 때 받는 값은 추가와 같아요. */
export class PatchMeNeighborhoodsSlotDto extends PostMeNeighborhoodsDto {}
