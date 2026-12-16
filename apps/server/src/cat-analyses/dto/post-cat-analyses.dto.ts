// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO (AI 분석 시작)
// 📍 이 파일: apps/server/src/cat-analyses/dto/post-cat-analyses.dto.ts
// 🔨 상태: Level 2 스텁 — multipart boolean/number 변환(@Transform) 검증 테스트 필요.
// 🔗 협력 및 연결 — cat-analyses.controller.ts, cat-analyses.service.ts.
// 📚 근거 — 02 §6.2·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class PostCatAnalysesDto {
  @ApiProperty({
    description: '현장인증 여부 (카메라 직접 촬영이면 true)',
    example: true,
  })
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  isFieldVerified: boolean;

  @ApiPropertyOptional({
    description: 'EXIF에서 추출한 촬영 월(1~12). 미저장, AI 배경 계절 프롬프트에만 사용',
    minimum: 1,
    maximum: 12,
    example: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  takenMonth?: number;
}

export class PostCatAnalysesResponseDto {
  @ApiProperty({
    description: '생성된 분석 작업 UUID (1시간 유효)',
    example: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
  })
  analysisId: string;
}
