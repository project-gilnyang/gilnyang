// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/feeding-spots/dto/post-feeding-spots.dto.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — spot-create.service.ts, feeding-spots.controller.ts. 사진 키는 B 업로드(purpose FEEDING_SPOT)가 만든 값.
// 📚 근거 — 03 §3.4 · §3.5 · §6.5.
//
// POST /api/v1/feeding-spots | 가드 M, A, G, S
// region_name · address는 요청으로 받지 않고 서버가 좌표로 채운다.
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
  Matches,
  Max,
  Min,
} from 'class-validator';

import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

/** B 공용 업로드가 만드는 밥자리 사진 키 모양 */
export const SPOT_KEY_PATTERN = /^private\/spot\/\d+\/[0-9a-f-]{36}\.webp$/;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class PostFeedingSpotsDto {
  // 이모지 1개는 1자로 세요(countGraphemes).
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
    example: '오후 6시쯤 자주 와요',
    maxLength: TEXT_LENGTH.spotMemo.max,
  })
  @Transform(trim)
  @IsOptional()
  @GraphemeLength(TEXT_LENGTH.spotMemo.min, TEXT_LENGTH.spotMemo.max)
  @IsString()
  memo?: string | null;

  @ApiProperty({ example: 37.5612 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: 126.9237 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @ApiProperty({
    type: [String],
    minItems: PHOTO_COUNT.feedingSpot.min,
    maxItems: PHOTO_COUNT.feedingSpot.max,
    example: ['private/spot/42/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e3f.webp'],
    description: 'POST /uploads/images (purpose FEEDING_SPOT)가 돌려준 키. 첫 번째가 대표 사진',
  })
  @IsArray()
  @ArrayMinSize(PHOTO_COUNT.feedingSpot.min)
  @ArrayMaxSize(PHOTO_COUNT.feedingSpot.max)
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(SPOT_KEY_PATTERN, { each: true })
  imageKeys: string[];
}

export class PostFeedingSpotsResponseDto {
  @ApiProperty({ description: '만든 밥자리 id', example: 12 })
  id!: number;
}
