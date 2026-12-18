// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO (도감 카드 발급)
// 📍 이 파일: apps/server/src/cats/dto/post-cats.dto.ts
// 🔨 상태: Level 2 스텁 — A @GraphemeLength 데코레이터 구현 후 교체 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts.
// 📚 근거 — 00 §5.4, 02 §6.7·§8, 06 §2.1, @gilnyang/shared TEXT_LENGTH.
// ══════════════════════════════════════════════════════════════

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TEXT_LENGTH } from '@gilnyang/shared';
import {
  IsBoolean,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

export const EAR_CUT_STATUS = {
  YES: 'YES',
  NONE: 'NONE',
  UNKNOWN: 'UNKNOWN',
} as const;

export type EarCutStatus = (typeof EAR_CUT_STATUS)[keyof typeof EAR_CUT_STATUS];

export const CAT_ATTRIBUTE = {
  SUN: 'SUN',
  FOREST: 'FOREST',
  WATER: 'WATER',
  MOON: 'MOON',
} as const;

export type CatAttribute = (typeof CAT_ATTRIBUTE)[keyof typeof CAT_ATTRIBUTE];

export class PostCatsDto {
  @ApiProperty({ example: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b' })
  @IsUUID()
  analysisId: string;

  @GraphemeLength(TEXT_LENGTH.catName.min, TEXT_LENGTH.catName.max)
  @ApiProperty({
    minLength: TEXT_LENGTH.catName.min,
    maxLength: TEXT_LENGTH.catName.max,
    example: '치즈',
  })
  @IsString()
  @MinLength(TEXT_LENGTH.catName.min)
  @MaxLength(TEXT_LENGTH.catName.max)
  name: string;

  @ApiProperty({ example: 'CHEESE' })
  @IsString()
  coatCode: string;

  @ApiProperty({ enum: EAR_CUT_STATUS, example: EAR_CUT_STATUS.YES })
  @IsEnum(EAR_CUT_STATUS)
  earCut: EarCutStatus;

  @GraphemeLength(TEXT_LENGTH.catGreeting.min, TEXT_LENGTH.catGreeting.max)
  @ApiPropertyOptional({
    maxLength: TEXT_LENGTH.catGreeting.max,
    nullable: true,
    example: '연남동 골목 대장',
  })
  @IsOptional()
  @IsString()
  @MaxLength(TEXT_LENGTH.catGreeting.max)
  note?: string | null;

  @ApiProperty({ example: 37.5635 })
  @IsLatitude()
  lat: number;

  @ApiProperty({ example: 126.9235 })
  @IsLongitude()
  lng: number;

  @ApiProperty({ example: '마포구 연남동' })
  @IsString()
  regionName: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isEmergency: boolean;
}

export class PostCatsResponseDto {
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

  @ApiPropertyOptional({ nullable: true, example: '연남동 골목 대장' })
  note: string | null;

  @ApiProperty({ example: '마포구 연남동' })
  regionName: string;

  @ApiProperty({ example: false })
  isRare: boolean;

  @ApiProperty({ example: true })
  isFieldVerified: boolean;

  @ApiProperty({ example: 'https://img.gilnyang.com/cutout/101.webp' })
  cutoutImageUrl: string;

  @ApiPropertyOptional({ nullable: true, example: null })
  artBgUrl: string | null;

  @ApiPropertyOptional({ nullable: true, example: null })
  bodyBgUrl: string | null;

  @ApiProperty({ example: '2026-12-01T09:12:00+09:00' })
  createdAt: string;
}
