// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/neighborhoods/dto/get-me-neighborhoods.dto.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — neighborhoods.controller.ts, my-neighborhoods.service.ts
// 📚 근거 — 03 §6.11 · §8, 06 API, ERD user_neighborhoods.
//
// GET /api/v1/me/neighborhoods | 가드 M, A, G, S | 활동 동네
// POST · PATCH도 같은 모양을 돌려줘요. lockedUntil은 화면의 `D-3` 표시에 써요
// (2026-12-28 사용자 결정, 정책 03 §6.11 '남은 기간 표시하지 않음'은 미개정).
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

  @ApiProperty({
    example: '2027-01-11T09:00:00+09:00',
    description: '다시 바꿀 수 있는 시각(KST). 지났으면 바로 바꿀 수 있어요.',
  })
  lockedUntil: string;
}

export class MeNeighborhoodsResponseDto {
  @ApiProperty({ type: [MyNeighborhoodDto], description: '칸 번호순, 최대 2곳' })
  neighborhoods: MyNeighborhoodDto[];
}
