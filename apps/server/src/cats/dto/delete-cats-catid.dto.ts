// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 응답 DTO (내 도감 카드 소프트 삭제)
// 📍 이 파일: apps/server/src/cats/dto/delete-cats-catid.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts.
// 📚 근거 — 02 §6.9·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty } from '@nestjs/swagger';

export class DeleteCatsCatIdResponseDto {
  @ApiProperty({ example: true })
  deleted: boolean;
}
