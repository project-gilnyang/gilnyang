// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO (내 도감 카드 수정)
// 📍 이 파일: apps/server/src/cats/dto/patch-cats-catid.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts.
// 📚 근거 — 02 §6.9·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TEXT_LENGTH } from '@gilnyang/shared';
import { IsEnum, IsLatitude, IsLongitude, IsOptional, IsString } from 'class-validator';

import { EAR_CUT_STATUS, type EarCutStatus } from './post-cats.dto.js';
import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

export class PatchCatsCatIdDto {
  @GraphemeLength(TEXT_LENGTH.catName.min, TEXT_LENGTH.catName.max)
  @ApiPropertyOptional({ minLength: TEXT_LENGTH.catName.min, maxLength: TEXT_LENGTH.catName.max })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'CHEESE' })
  @IsOptional()
  @IsString()
  coatCode?: string;

  @ApiPropertyOptional({ enum: EAR_CUT_STATUS })
  @IsOptional()
  @IsEnum(EAR_CUT_STATUS)
  earCut?: EarCutStatus;

  @GraphemeLength(TEXT_LENGTH.catGreeting.min, TEXT_LENGTH.catGreeting.max)
  @ApiPropertyOptional({ type: String, maxLength: TEXT_LENGTH.catGreeting.max, nullable: true })
  @IsOptional()
  @IsString()
  note?: string | null;

  @ApiPropertyOptional({ example: 37.5635 })
  @IsOptional()
  @IsLatitude()
  lat?: number;

  @ApiPropertyOptional({ example: 126.9235 })
  @IsOptional()
  @IsLongitude()
  lng?: number;

  @ApiPropertyOptional({ example: '마포구 연남동' })
  @IsOptional()
  @IsString()
  regionName?: string;
}

export class PatchCatsCatIdResponseDto {
  @ApiProperty({ example: 101 })
  id: number;

  @ApiProperty({ example: '2026-12-01T10:00:00+09:00' })
  updatedAt: string;
}
