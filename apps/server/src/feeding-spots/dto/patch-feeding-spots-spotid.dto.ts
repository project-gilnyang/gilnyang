// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청 DTO
// 📍 이 파일: apps/server/src/feeding-spots/dto/patch-feeding-spots-spotid.dto.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — spot-update.service.ts, feeding-spots.controller.ts
// 📚 근거 — 03 §6.7.
//
// PATCH /api/v1/feeding-spots/:spotId | 가드 M, A, G, S
// 별칭 · 사진은 화면의 최종 값을 보내요. 위치(lat · lng)는 옮겼을 때만 둘 다 보내요.
// ══════════════════════════════════════════════════════════════
import { PHOTO_COUNT, TEXT_LENGTH } from '@gilnyang/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** 둘 중 하나라도 보내면 둘 다 검사해요. */
const isMoving = (dto: { lat?: unknown; lng?: unknown }) =>
  dto.lat !== undefined || dto.lng !== undefined;

export class PatchFeedingSpotsSpotidDto {
  @ApiProperty({
    example: '연남동 놀이터 뒤',
    minLength: TEXT_LENGTH.spotAlias.min,
    maxLength: TEXT_LENGTH.spotAlias.max,
  })
  @Transform(trim)
  @GraphemeLength(TEXT_LENGTH.spotAlias.min, TEXT_LENGTH.spotAlias.max)
  @IsString()
  alias: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: TEXT_LENGTH.spotMemo.max,
    description: '보내지 않으면 그대로, 빈 값이면 지워요.',
  })
  @Transform(trim)
  @IsOptional()
  @GraphemeLength(TEXT_LENGTH.spotMemo.min, TEXT_LENGTH.spotMemo.max)
  @IsString()
  memo?: string | null;

  @ApiPropertyOptional({ example: 37.5612 })
  @ValidateIf(isMoving)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @ApiPropertyOptional({ example: 126.9237 })
  @ValidateIf(isMoving)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @ApiProperty({
    type: [String],
    minItems: PHOTO_COUNT.feedingSpot.min,
    maxItems: PHOTO_COUNT.feedingSpot.max,
    description: '남길 사진과 새 사진의 키(화면 순서, 첫 장이 대표). 빠진 사진은 지워요.',
  })
  @IsArray()
  @ArrayMinSize(PHOTO_COUNT.feedingSpot.min)
  @ArrayMaxSize(PHOTO_COUNT.feedingSpot.max)
  @ArrayUnique()
  @IsString({ each: true })
  imageKeys: string[];
}
