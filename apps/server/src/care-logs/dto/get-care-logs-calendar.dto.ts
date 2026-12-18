// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/care-logs/dto/get-care-logs-calendar.dto.ts
// 🔨 상태: 구현(2026-12-18) — 응답 DTO(범위 range + 주황 점 fedDates). 요청 파라미터는 없어요.
// 🔗 협력 및 연결 — delete-feeding-spots-spotid-care-log.dto.ts, get-care-logs-date.dto.ts, post-feeding-spots-spotid-care-log.dto.ts, put-feeding-spots-spotid-care-memo.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/care-logs/calendar | 가드 M, A, G, S
// 달력 범위 + 주황 점 날짜
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty } from '@nestjs/swagger';

export class GetCareLogsCalendarRangeDto {
  @ApiProperty({ type: String, example: '2026-11-30' })
  start: string;
  @ApiProperty({ type: String, example: '2026-12-27' })
  end: string;
}

export class GetCareLogsCalendarResponseDto {
  @ApiProperty({ type: GetCareLogsCalendarRangeDto })
  range: GetCareLogsCalendarRangeDto;
  @ApiProperty({ type: [String] })
  fedDates: string[];
}
