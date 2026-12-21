// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO (안부 탭 목록)
// 📍 이 파일: apps/server/src/cats/dto/get-cats-mine.dto.ts
// 🔨 상태: 구현 — 내가 등록한 고양이 목록 + 전체 수 · 등록일.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts.
// 📚 근거 — 02 §6.15·§8, 06 §2.1.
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

export const MY_CATS_SORT = {
  LATEST: 'latest',
  OLDEST: 'oldest',
} as const;

export type MyCatsSort = (typeof MY_CATS_SORT)[keyof typeof MY_CATS_SORT];

export class GetCatsMineQueryDto {
  @ApiPropertyOptional({ enum: MY_CATS_SORT, default: MY_CATS_SORT.LATEST })
  @IsOptional()
  @IsEnum(MY_CATS_SORT)
  sort?: MyCatsSort = MY_CATS_SORT.LATEST;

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

export class MyCatItemDto {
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

  @ApiProperty({ description: '고양이 등록 시각', example: '2026-12-17T19:00:00+09:00' })
  createdAt: string;
}

export class GetCatsMineResponseDto {
  @ApiProperty({ type: [MyCatItemDto] })
  items: MyCatItemDto[];

  @ApiPropertyOptional({ type: Number, nullable: true, example: null })
  nextCursor: number | null;

  @ApiProperty({
    description: '내가 등록한 고양이 전체 수 (삭제 제외, 운영자 숨김 포함). 커서와 상관없음',
    example: 8,
  })
  totalCount: number;
}
