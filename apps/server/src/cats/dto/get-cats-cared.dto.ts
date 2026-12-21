// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO (안부 탭 목록)
// 📍 이 파일: apps/server/src/cats/dto/get-cats-cared.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts.
// 📚 근거 — 02 §6.11·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

import {
  CAT_ATTRIBUTE,
  EAR_CUT_STATUS,
  type CatAttribute,
  type EarCutStatus,
} from './post-cats.dto.js';

export const CARED_SORT = {
  LATEST: 'latest',
  OLDEST: 'oldest',
} as const;

export type CaredSort = (typeof CARED_SORT)[keyof typeof CARED_SORT];

export class GetCatsCaredQueryDto {
  @ApiPropertyOptional({ enum: CARED_SORT, default: CARED_SORT.LATEST })
  @IsOptional()
  @IsEnum(CARED_SORT)
  sort?: CaredSort = CARED_SORT.LATEST;

  @ApiPropertyOptional({
    description: '커서: 직전 응답의 nextCursor(마지막 고양이 ID). 고양이 등록 순서로 정렬',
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

export class CaredCatItemDto {
  @ApiProperty({ example: 101 })
  id: number;

  @ApiProperty({ example: 1 })
  catalogNo: number;

  @ApiProperty({ example: '치즈' })
  name: string;

  @ApiProperty({ example: 'CHEESE' })
  coatCode: string;

  @ApiProperty({ enum: CAT_ATTRIBUTE, example: CAT_ATTRIBUTE.SUN })
  attribute: CatAttribute;

  @ApiProperty({ enum: EAR_CUT_STATUS, example: EAR_CUT_STATUS.YES })
  earCut: EarCutStatus;

  @ApiProperty({ example: '마포구 연남동' })
  regionName: string;

  @ApiProperty({ example: false })
  isRare: boolean;

  @ApiProperty({ example: true })
  isFieldVerified: boolean;

  @ApiProperty({ example: 'https://img.gilnyang.com/cutout/101.webp' })
  cutoutImageUrl: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  artBgUrl: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  bodyBgUrl: string | null;

  @ApiProperty({ example: 6 })
  careCount: number;

  @ApiProperty({ example: false })
  isHiddenByAdmin: boolean;
}

export class GetCatsCaredResponseDto {
  @ApiProperty({ type: [CaredCatItemDto] })
  items: CaredCatItemDto[];

  @ApiPropertyOptional({ type: Number, nullable: true, example: null })
  nextCursor: number | null;
}
