// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/feeding-sos/dto/post-feeding-sos-sosid-close.dto.ts
// 🔨 상태: 구현(2026-12-21) — 요청 DTO. 응답은 SosDetailResponseDto(get-feeding-sos-sosid.dto.ts).
// 🔗 협력 및 연결 — get-feeding-sos-sosid.dto.ts, post-feeding-sos-sosid-accept.dto.ts, post-feeding-sos-sosid-cancel-complete.dto.ts, post-feeding-sos-sosid-complete.dto.ts, post-feeding-sos-sosid-give-up.dto.ts, post-feeding-spots-spotid-sos.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/feeding-sos/:sosId/close | 가드 M, A, G, S
// 요청자 마감 (`expectedStatus` → `409`)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class PostFeedingSosSosIdCloseDto {
  // 화면이 알던 상태. DB 상태와 다르면 409 STATE_CHANGED (정책 04 §6.8)
  @ApiProperty({ enum: ['OPEN', 'ACCEPTED'] })
  @IsIn(['OPEN', 'ACCEPTED'])
  expectedStatus: 'OPEN' | 'ACCEPTED';
}
