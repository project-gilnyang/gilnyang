// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/neighborhoods/dto/post-me-neighborhoods.dto.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — neighborhoods.controller.ts, patch-me-neighborhoods-slot.dto.ts
// 📚 근거 — 03 §6.11 · §8, 06 API, ERD user_neighborhoods.
//
// POST /api/v1/me/neighborhoods | 가드 M, A, G, S | 동네 2 추가 (+14일)
// NeighborhoodSearch의 { regionCode, regionName }만 받아요. 좌표는 서버가 verifyRegion(카카오) 값을 저장해요.
// ══════════════════════════════════════════════════════════════

import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';

export class PostMeNeighborhoodsDto {
  @ApiProperty({ example: '1144012400', description: '법정동 코드(숫자 10자리)' })
  @IsString()
  @Matches(/^\d{10}$/)
  regionCode: string;

  @ApiProperty({ example: '마포구 연남동', description: '구 + 동 (카카오 검색어로 써요)' })
  @IsString()
  @Length(1, 60) // region_name VARCHAR(60)
  regionName: string;
}
