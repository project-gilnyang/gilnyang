// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/notifications/dto/get-notifications.dto.ts
// 🔨 상태: 구현(2026-12-18)
// 🔗 협력 및 연결 — get-notifications-unread-count.dto.ts, patch-notifications-id-read.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/notifications | 가드 M, A, S
// 활동 알림 (커서 무한 스크롤)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  NOTIFICATION_TARGET_TYPE,
  NOTIFICATION_TYPE,
  type NotificationTargetType,
  type NotificationType,
} from '../notification.types.js';

//요청: GET /notifications?cursor=31&limit=20
export class GetNotificationsQueryDto {
  @ApiPropertyOptional({
    description: '커서: 직전 응답의 nextCursor(마지막 알림 ID). 처음에는 비워요',
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cursor?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 20;
}

export class NotificationItemDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: NOTIFICATION_TYPE })
  type: NotificationType;

  @ApiProperty({ example: '🍚 급식 SOS가 마감됐어요' })
  title: string;

  @ApiProperty({ example: '골목 밥자리' })
  targetName: string;

  @ApiProperty({ enum: NOTIFICATION_TARGET_TYPE, nullable: true })
  targetType: NotificationTargetType | null;

  @ApiProperty({ type: Number, example: 1, nullable: true })
  targetId: number | null;

  @ApiProperty({ example: true })
  isRead: boolean;

  @ApiProperty({ example: '2026-12-18T19:30:00+09:00' })
  createdAt: string;
}

//응답
export class GetNotificationsResponseDto {
  @ApiProperty({
    type: NotificationItemDto,
    isArray: true,
  })
  items: NotificationItemDto[];

  @ApiProperty({
    type: Number,
    example: 31,
    nullable: true,
    description: '다음 페이지가 있으면 마지막 알림 ID, 없으면 null',
  })
  nextCursor: number | null;
}
