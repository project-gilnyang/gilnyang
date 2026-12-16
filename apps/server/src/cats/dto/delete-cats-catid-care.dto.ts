// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 응답 DTO (안부 챙기기 해제)
// 📍 이 파일: apps/server/src/cats/dto/delete-cats-catid-care.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, care.service.ts.
// 📚 근거 — 02 §6.10·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty } from '@nestjs/swagger';

export class DeleteCatsCatIdCareResponseDto {
  @ApiProperty({ example: 6 })
  careCount: number;

  @ApiProperty({ example: false })
  isCared: boolean;
}
