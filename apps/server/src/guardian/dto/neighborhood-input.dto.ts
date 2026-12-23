// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/neighborhood-input.dto.ts
// 🔨 상태: 구현(2026-12-23). 승급 코드 승급 · 승급 B 신청이 같이 써요.
// 🔗 협력 및 연결 — post-guardian-promote-by-code.dto.ts, post-guardian-applications.dto.ts, neighborhoods(C setInitial)
// 📚 근거 — 04 §8.4 요청 예시(neighborhoods), 03 §6.12(NeighborhoodSearch onConfirm 모양), ERD user_neighborhoods · guardian_application_neighborhoods
//
// 모양은 C NeighborhoodSearch가 돌려주는 { regionCode, regionName, lat, lng }와 같아요. slot은 배열 순서(1, 2)로 정해요.
// ⚠️ C의 동네 검색 API가 아직 없어서 서버는 형식만 확인하고 값을 믿어요(2026-12-23 사용자 결정). C API가 생기면 다시 검토.

import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Length, Max, Min } from 'class-validator';

export class NeighborhoodInputDto {
  @ApiProperty({ example: '1144071000', description: '행정동 코드' })
  @IsString()
  @Length(1, 20) // region_code VARCHAR(20)
  regionCode: string;

  @ApiProperty({ example: '마포구 연남동', description: '구 + 동' })
  @IsString()
  @Length(1, 60) // region_name VARCHAR(60)
  regionName: string;

  @ApiProperty({ example: 37.5635, description: '동네 중심 위도' })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: 126.9235, description: '동네 중심 경도' })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  lng: number;
}
