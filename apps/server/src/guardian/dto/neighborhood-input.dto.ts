// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/neighborhood-input.dto.ts
// 🔨 상태: 구현(2026-12-23). 승급 코드 승급 · 승급 B 신청이 같이 써요. 동네 기준은 법정동(C 검색 API와 같음).
// 🔗 협력 및 연결 — post-guardian-promote-by-code.dto.ts, post-guardian-applications.dto.ts, neighborhoods(C setInitial)
// 📚 근거 — 04 §8.4 요청 예시(neighborhoods), 03 §6.12(NeighborhoodSearch onConfirm 모양), ERD user_neighborhoods · guardian_application_neighborhoods
//
// 모양은 C NeighborhoodSearch가 돌려주는 { regionCode, regionName, lat, lng }와 같아요. slot은 배열 순서(1, 2)로 정해요.
// regionCode는 C 검색 API가 주는 법정동 코드(카카오 b_code, 숫자 10자리)예요.
// ⚠️ 서버는 형식만 확인하고 값(이름 · 좌표가 그 코드와 맞는지)은 믿어요(2026-12-23 사용자 결정).

import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Length, Matches, Max, Min } from 'class-validator';

export class NeighborhoodInputDto {
  @ApiProperty({ example: '1144012400', description: '법정동 코드(숫자 10자리)' })
  @IsString()
  @Matches(/^\d{10}$/) // region_code VARCHAR(20)에 들어가는 법정동 코드
  regionCode: string;

  @ApiProperty({ example: '마포구 연남동', description: '구 + 동' })
  @IsString()
  @Length(1, 60) // region_name VARCHAR(60)
  regionName: string;

  @ApiProperty({ example: 37.5644, description: '동네 중심 위도' })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: 126.922, description: '동네 중심 경도' })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  lng: number;
}
