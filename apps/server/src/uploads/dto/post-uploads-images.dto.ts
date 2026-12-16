// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO
// 📍 이 파일: apps/server/src/uploads/dto/post-uploads-images.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — uploads.controller.ts, uploads.service.ts.
// 📚 근거 — 02 §6.1·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

export const UPLOAD_PURPOSE = {
  PROFILE: 'PROFILE',
  GUARDIAN_EVIDENCE: 'GUARDIAN_EVIDENCE',
  FEEDING_SPOT: 'FEEDING_SPOT',
} as const;

export type UploadPurpose = (typeof UPLOAD_PURPOSE)[keyof typeof UPLOAD_PURPOSE];

export class PostUploadsImagesDto {
  @ApiPropertyOptional({
    enum: UPLOAD_PURPOSE,
    description: '업로드 용도 (S3 비공개 버킷 경로 접두사 결정)',
    example: UPLOAD_PURPOSE.FEEDING_SPOT,
  })
  @IsOptional()
  @IsEnum(UPLOAD_PURPOSE)
  purpose?: UploadPurpose;
}

export class PostUploadsImagesResponseDto {
  @ApiProperty({
    description: '비공개 S3 버킷에 저장된 객체 키',
    example: 'private/spot/42/9f1c.jpg',
  })
  key: string;
}
