// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청 DTO
// 📍 이 파일: apps/server/src/feeding-spots/dto/delete-feeding-spots-spotid.dto.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — spot-delete.service.ts, feeding-spots.controller.ts
// 📚 근거 — 03 §6.8.
//
// DELETE /api/v1/feeding-spots/:spotId?expectedSosStatus= | 가드 M, A, G, S
// 화면이 알던 SOS 상태를 쿼리 문자열로 보내요(DELETE 본문은 쓰지 않음).
// ══════════════════════════════════════════════════════════════
import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export const EXPECTED_SOS_STATUSES = ['NONE', 'OPEN', 'ACCEPTED'] as const;
export type ExpectedSosStatus = (typeof EXPECTED_SOS_STATUSES)[number];

export class DeleteFeedingSpotsSpotidQueryDto {
  @ApiProperty({
    enum: EXPECTED_SOS_STATUSES,
    description: '화면이 알던 진행 중 SOS 상태. 없으면 NONE',
  })
  @IsIn(EXPECTED_SOS_STATUSES)
  expectedSosStatus: ExpectedSosStatus;
}
