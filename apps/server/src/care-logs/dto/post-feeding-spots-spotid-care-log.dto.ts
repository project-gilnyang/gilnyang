// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/care-logs/dto/post-feeding-spots-spotid-care-log.dto.ts
// 🔨 상태: 구현(2026-12-18) — 요청 DTO · 응답 DTO(CareLogDto · CareLogResponseDto, DELETE도 같이 씀).
// 🔗 협력 및 연결 — delete-feeding-spots-spotid-care-log.dto.ts, get-care-logs-calendar.dto.ts, get-care-logs-date.dto.ts, put-feeding-spots-spotid-care-memo.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S
// 오늘 급식 기록 (`targetDate` ≠ 오늘이면 `400`)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class CareLogDto {
  @ApiProperty({ enum: ['OWNER', 'SOS_NEIGHBOR'] })
  type: 'OWNER' | 'SOS_NEIGHBOR';
  @ApiProperty({ example: '2026-12-18T18:40:00+09:00' })
  fedAt: string;
}

export class PostFeedingSpotsSpotIdCareLogDto {
  @ApiProperty({ example: '2026-12-18' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  targetDate: string;
}

export class CareLogResponseDto {
  @ApiProperty({ type: CareLogDto, nullable: true })
  careLog: CareLogDto | null;
}
