// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 응답 DTO (지도 하단 목록 시트)
// 📍 이 파일: apps/server/src/map/dto/get-map-cats.dto.ts
// 🔨 상태: 구현(2026-12-21) — 단위 테스트 통과 · 실 DB curl 확인(2026-12-21). 20마리 초과 · isRare · TNR 데이터는 미확인.
// 🔗 협력 및 연결 — map.controller.ts, map.service.ts. 요청은 get-map-pins.dto.ts의 GetMapPinsQueryDto를 재사용한다.
// 📚 근거 — 03 §6.2(홈 지도), 02(B, 목록 썸네일 추가 예정). ⚠️ 정책 03에는 이 API가 아직 없다(정책 미개정, B와 합의).
//
// GET /api/v1/map/cats | 가드 M, oA | 화면 중심에서 가까운 순 최대 20마리 요약.
// 이미지 URL(cutoutImageUrl · artBgUrl)은 DB에 이미 공개 URL(img.gilnyang.com)로 저장돼 있어 서명 없이 그대로 내린다.
// 좌표(lat · lng)는 응답에 넣지 않는다. 위치 흐리기 기준은 map.service.ts.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  CAT_ATTRIBUTE,
  EAR_CUT_STATUS,
  type CatAttribute,
  type EarCutStatus,
} from '../../cats/dto/post-cats.dto.js';

export class MapCatSummaryDto {
  @ApiProperty({ example: 101 })
  catId: number;

  @ApiProperty({ example: '치즈' })
  name: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '화단 뒤에서 식빵 굽는 중' })
  note: string | null;

  @ApiProperty({ enum: CAT_ATTRIBUTE, example: CAT_ATTRIBUTE.SUN })
  attribute: CatAttribute;

  @ApiProperty({ enum: EAR_CUT_STATUS, example: EAR_CUT_STATUS.YES })
  earCut: EarCutStatus;

  @ApiProperty({ example: false })
  isRare: boolean;

  @ApiProperty({ example: 'https://img.gilnyang.com/cutout/101.webp' })
  cutoutImageUrl: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: null })
  artBgUrl: string | null;
}

export class GetMapCatsResponseDto {
  @ApiProperty({
    type: [MapCatSummaryDto],
    description: '화면 중심에서 가까운 순, 최대 20마리',
  })
  cats: MapCatSummaryDto[];
}
