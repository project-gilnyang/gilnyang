// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/care-logs/dto/delete-feeding-spots-spotid-care-log.dto.ts
// 🔨 상태: 구현(2026-12-18) — 요청 쿼리 DTO. 응답은 POST와 같은 CareLogResponseDto.
// 🔗 협력 및 연결 — get-care-logs-calendar.dto.ts, get-care-logs-date.dto.ts, post-feeding-spots-spotid-care-log.dto.ts, put-feeding-spots-spotid-care-memo.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// DELETE /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S
// 오늘 급식 해제 (`SOS_NEIGHBOR`는 불가)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

// DELETE는 본문을 버리는 도구가 있어서 targetDate를 쿼리(?targetDate=YYYY-MM-DD)로 받아요.
// 응답은 POST와 같은 모양이라 CareLogResponseDto(post-…care-log.dto.ts)를 그대로 써요.
export class DeleteFeedingSpotsSpotIdCareLogQueryDto {
  @ApiProperty({ example: '2026-12-18' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  targetDate: string;
}
