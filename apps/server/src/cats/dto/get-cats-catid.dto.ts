// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 응답 DTO (고양이 상세)
// 📍 이 파일: apps/server/src/cats/dto/get-cats-catid.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts.
// 📚 근거 — 02 §6.8·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  CAT_ATTRIBUTE,
  EAR_CUT_STATUS,
  type CatAttribute,
  type EarCutStatus,
} from './post-cats.dto.js';

export class GetCatsCatIdResponseDto {
  @ApiProperty({ example: 101 })
  id: number;

  @ApiProperty({ example: 1 })
  catalogNo: number;

  @ApiProperty({ example: '치즈' })
  name: string;

  @ApiProperty({ example: 'CHEESE' })
  coatCode: string;

  @ApiProperty({ enum: CAT_ATTRIBUTE, example: CAT_ATTRIBUTE.SUN })
  attribute: CatAttribute;

  @ApiProperty({ enum: EAR_CUT_STATUS, example: EAR_CUT_STATUS.YES })
  earCut: EarCutStatus;

  @ApiPropertyOptional({ type: String, nullable: true, example: '연남동 골목 대장' })
  note: string | null;

  @ApiProperty({
    example: 37.5635,
    description: '위도. 작성자 본인만 정확한 값, 그 밖에는 약 270m 칸 안의 흐린 값',
  })
  lat: number;

  @ApiProperty({
    example: 126.9235,
    description: '경도. 작성자 본인만 정확한 값, 그 밖에는 약 270m 칸 안의 흐린 값',
  })
  lng: number;

  @ApiProperty({ example: '마포구 연남동' })
  regionName: string;

  @ApiProperty({ example: false })
  isRare: boolean;

  @ApiProperty({ example: true })
  isFieldVerified: boolean;

  @ApiProperty({ example: 'https://img.gilnyang.com/cutout/101.webp' })
  cutoutImageUrl: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: null })
  artBgUrl: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: null })
  bodyBgUrl: string | null;

  @ApiProperty({ example: 6 })
  careCount: number;

  @ApiPropertyOptional({ type: String, nullable: true, example: '졸린고등어' })
  authorNickname: string | null;

  @ApiProperty({ example: true })
  isMine: boolean;

  @ApiProperty({ example: true })
  isCared: boolean;

  @ApiProperty({ example: false })
  isHiddenByAdmin: boolean;

  @ApiProperty({ example: '2026-12-01T09:12:00+09:00' })
  createdAt: string;
}
