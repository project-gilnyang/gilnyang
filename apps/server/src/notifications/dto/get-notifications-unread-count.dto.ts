// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/notifications/dto/get-notifications-unread-count.dto.ts
// 🔨 상태: 구현(2026-12-18)
// 🔗 협력 및 연결 — get-notifications.dto.ts, patch-notifications-id-read.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/notifications/unread-count | 가드 M, A, S
// 빨간 점 (활동 + 공지)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty } from '@nestjs/swagger';

export class GetNotificationsUnreadCountResponseDto {
  @ApiProperty({ example: 1 })
  activityCount: number;

  @ApiProperty({ example: 1 })
  noticeCount: number;

  @ApiProperty({ example: 1 })
  totalCount: number;
}
