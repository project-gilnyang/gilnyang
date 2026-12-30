// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/feeding-spots/dto/get-feeding-spots-nearby.dto.ts
// 🔨 상태: 구현(2026-12-22) — 화면 범위 요청 · 핀 목록 응답. 좌표 필드 규칙은 map/pins와 같다.
// 🔗 협력 및 연결 — feeding-spots.controller.ts, feeding-spots.service.ts, feeding-spots.types.ts(SpotPin).
// 📚 근거 — 03 §6.2 · §8.1, 06 API.
//
// GET /api/v1/feeding-spots/nearby | 가드 M, A, G, S
// 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength다.
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

export class GetFeedingSpotsNearbyQueryDto {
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
}

export class FeedingSpotPinDto {
  @ApiProperty({ example: 12 })
  id: number;

  @ApiProperty({ example: 37.561 })
  lat: number;

  @ApiProperty({ example: 126.924 })
  lng: number;

  @ApiProperty({
    example: false,
    description: '아직 수락되지 않은 급식 SOS(OPEN, 날짜가 오늘 이후)가 있으면 true',
  })
  hasOpenSos: boolean;
}

export class GetFeedingSpotsNearbyResponseDto {
  @ApiProperty({ type: [FeedingSpotPinDto], description: '최근 등록순, 최대 300개' })
  pins: FeedingSpotPinDto[];

  @ApiProperty({ description: '화면 안에 300개보다 많아서 잘렸다면 true' })
  truncated: boolean;
}
