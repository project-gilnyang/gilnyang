// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/web-push/dto/patch-me-push-setting.dto.ts
// 🔨 상태: 구현(2026-12-30)
// 🔗 협력 및 연결 — delete-me-push-subscriptions.dto.ts, post-me-push-subscriptions.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// PATCH /api/v1/me/push-setting | 가드 M, A, S
// 알림 받기 켜기 · 끄기
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class PatchMePushRequest {
  @ApiProperty({ example: true, description: '알림 받기 켜기(true)·끄기(false)' })
  @IsBoolean()
  enabled: boolean;
}
