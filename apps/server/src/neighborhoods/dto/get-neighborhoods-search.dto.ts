// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/neighborhoods/dto/get-neighborhoods-search.dto.ts
// 🔨 상태: 검색 요청·응답 구현(2026-12-23).
// 🔗 협력 및 연결 — neighborhoods.controller.ts가 사용.
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/neighborhoods/search | 가드 M, A, S
// 법정동 검색 (위저드 · 마이 공용) — 2026-12-23 사용자 결정, 03 §6.12
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString } from 'class-validator';

import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

/** 검색어 최대 길이 (정책 03 §3.4의 제안값, 팀 확인 전) */
const QUERY_MAX_LENGTH = 30;

export class GetNeighborhoodsSearchQueryDto {
  @ApiProperty({ example: '연남', minLength: 1, maxLength: QUERY_MAX_LENGTH })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @GraphemeLength(1, QUERY_MAX_LENGTH)
  q: string;
}

export class NeighborhoodSearchItemDto {
  @ApiProperty({ example: '1144012400', description: '법정동 코드' })
  regionCode: string;

  @ApiProperty({ example: '마포구 연남동' })
  regionName: string;

  @ApiProperty({ example: '서울 마포구 연남동', description: '같은 이름의 동네를 구분하는 표시용' })
  addressName: string;

  @ApiProperty({ example: 37.5644 })
  lat: number;

  @ApiProperty({ example: 126.922 })
  lng: number;
}

export class GetNeighborhoodsSearchResponseDto {
  @ApiProperty({ type: [NeighborhoodSearchItemDto] })
  regions: NeighborhoodSearchItemDto[];
}
