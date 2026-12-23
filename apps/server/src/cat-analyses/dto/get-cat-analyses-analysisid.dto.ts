// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 응답 DTO (AI 분석 폴링)
// 📍 이 파일: apps/server/src/cat-analyses/dto/get-cat-analyses-analysisid.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cat-analyses.controller.ts, cat-analyses.service.ts.
// 📚 근거 — 02 §6.3·§8, 06 §2.1, ERD cat_analyses.
// ══════════════════════════════════════════════════════════════

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const ANALYSIS_STATUS = {
  PROCESSING: 'PROCESSING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED_RECOGNITION: 'FAILED_RECOGNITION',
  FAILED_ERROR: 'FAILED_ERROR',
} as const;

export type AnalysisStatus = (typeof ANALYSIS_STATUS)[keyof typeof ANALYSIS_STATUS];

export const ANALYSIS_STAGE = {
  CHECKING: 'CHECKING',
  CUTOUT: 'CUTOUT',
  COAT: 'COAT',
  NAMING: 'NAMING',
} as const;

export type AnalysisStage = (typeof ANALYSIS_STAGE)[keyof typeof ANALYSIS_STAGE];

export class SuggestedCatInfoDto {
  @ApiPropertyOptional({ type: String, example: '치즈', nullable: true })
  name: string | null;

  @ApiPropertyOptional({ type: String, example: 'CHEESE', nullable: true })
  coatCode: string | null;

  @ApiPropertyOptional({ type: String, example: 'SUN', nullable: true })
  attribute: string | null;

  @ApiPropertyOptional({ type: String, example: 'YES', nullable: true })
  earCut: string | null;

  @ApiPropertyOptional({ type: String, example: '연남동 골목 대장', nullable: true })
  note: string | null;
}

export class GetCatAnalysisResponseDto {
  @ApiProperty({ example: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b' })
  analysisId: string;

  @ApiProperty({ enum: ANALYSIS_STATUS, example: ANALYSIS_STATUS.SUCCEEDED })
  status: AnalysisStatus;

  @ApiPropertyOptional({ enum: ANALYSIS_STAGE, nullable: true, example: null })
  stage: AnalysisStage | null;

  @ApiPropertyOptional({
    type: String,
    example: 'https://img.gilnyang.com/cutout/6d3f.webp',
    nullable: true,
  })
  cutoutImageUrl: string | null;

  @ApiPropertyOptional({ type: String, example: null, nullable: true })
  artBgUrl: string | null;

  @ApiPropertyOptional({ type: String, example: null, nullable: true })
  bodyBgUrl: string | null;

  @ApiPropertyOptional({ type: SuggestedCatInfoDto, nullable: true })
  suggested: SuggestedCatInfoDto | null;

  @ApiProperty({
    description: '분석 결과 만료 시각 (ISO 8601)',
    example: '2026-12-03T15:12:00+09:00',
  })
  expiresAt: string;
}
