// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/neighborhoods/dto/get-me-neighborhoods.dto.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — neighborhoods.controller.ts, my-neighborhoods.service.ts
// 📚 근거 — 03 §6.11 · §8, 06 API, ERD user_neighborhoods.
//
// GET /api/v1/me/neighborhoods | 가드 M, A, G, S | 활동 동네
// POST · PATCH도 같은 모양을 돌려줘요. 남은 기간은 화면에 표시하지 않아서(03 §6.11) lockedUntil은 넣지 않아요.
// ══════════════════════════════════════════════════════════════

import { ApiProperty } from '@nestjs/swagger';

export class MyNeighborhoodDto {
  @ApiProperty({ enum: [1, 2], description: '동네 칸 번호' })
  slot: number;

  @ApiProperty({ example: '1144012400', description: '법정동 코드(숫자 10자리)' })
  regionCode: string;

  @ApiProperty({ example: '마포구 연남동' })
  regionName: string;

  @ApiProperty({ example: 37.5626, description: '동네 중심 위도' })
  lat: number;

  @ApiProperty({ example: 126.9255, description: '동네 중심 경도' })
  lng: number;
}

export class MeNeighborhoodsResponseDto {
  @ApiProperty({ type: [MyNeighborhoodDto], description: '칸 번호순, 최대 2곳' })
  neighborhoods: MyNeighborhoodDto[];
}
