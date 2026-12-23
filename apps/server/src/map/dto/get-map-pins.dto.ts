// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/map/dto/get-map-pins.dto.ts
// 🔨 상태: 구현(2026-12-21) — 쿼리 DTO · 응답 DTO(정책 03 §8.3 예시 모양).
// 🔗 협력 및 연결 — map.controller.ts, map.service.ts.
// 📚 근거 — 03 §6.2·§8.1, 06 API.
//
// GET /api/v1/map/pins | 가드 M, oA
// **고양이 핀만** (화면 범위, `caredOnly`, 최대 300 + `truncated`). B `publicFilter`로 정지 · 숨김 · 삭제 제외
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, Max, Min } from 'class-validator';

// 요청: 화면 범위. 남서 → 북동 순서로 위도(Lat), 경도(Lng)를 받는다.남서 값이 북동 값보다 작아야 한다.(아니면 서비스에서 400 에러).
export class GetMapPinsQueryDto {
  @ApiProperty({ example: 37.55, description: '화면 남서쪽 위도' })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  swLat: number;

  @ApiProperty({ example: 126.91, description: '화면 남서쪽 경도' })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  swLng: number;

  @ApiProperty({ example: 37.57, description: '화면 북동쪽 위도' })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  neLat: number;

  @ApiProperty({ example: 126.93, description: '화면 북동쪽 경도' })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  neLng: number;

  @ApiPropertyOptional({
    example: false,
    description: '♡ 필터. 내가 안부 챙기는 고양이만(로그인한 경우). 비로그인이면 무시해요.',
  })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  caredOnly?: boolean;
}

export class MapPinDto {
  @ApiProperty({ example: 101 })
  catId: number;

  @ApiProperty({ example: 37.561, description: '위도. 약 500m 칸 안의 흐린 값' })
  lat: number;

  @ApiProperty({ example: 126.924, description: '경도. 약 500m 칸 안의 흐린 값' })
  lng: number;

  @ApiProperty({ description: '내가 안부 챙기는 고양이인가요? (비로그인은 항상 false)' })
  isCared: boolean;
}

export class GetMapPinsResponseDto {
  @ApiProperty({ type: [MapPinDto] })
  pins: MapPinDto[];

  @ApiProperty({ description: '화면 안에 300개보다 많아서 잘렸나요?' })
  truncated: boolean;
}
