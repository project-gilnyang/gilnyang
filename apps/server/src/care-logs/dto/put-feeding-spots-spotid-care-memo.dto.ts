// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/care-logs/dto/put-feeding-spots-spotid-care-memo.dto.ts
// 🔨 상태: 구현(2026-12-18) — 요청 · 응답 DTO.
// 🔗 협력 및 연결 — delete-feeding-spots-spotid-care-log.dto.ts, get-care-logs-calendar.dto.ts, get-care-logs-date.dto.ts, post-feeding-spots-spotid-care-log.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// PUT /api/v1/feeding-spots/:spotId/care-memo | 가드 M, A, G, S
// 오늘 메모 저장 · 수정 · 0자 삭제
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { TEXT_LENGTH } from '@gilnyang/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

// 형식(날짜 모양 · 글자 수)은 전역 검증 파이프가 이 DTO로 확인해요(맞지 않으면 400).
// "targetDate가 오늘(KST)인지"는 요청 시각에 따라 달라서 서비스에서 확인해요(DATE_CHANGED).

export class PutFeedingSpotsSpotIdCareMemoDto {
  @ApiProperty({ example: '2026-12-18' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  targetDate: string;

  // 0자 = 오늘 메모 삭제. 이모지 1개는 1자로 세요(countGraphemes).
  @GraphemeLength(TEXT_LENGTH.careMemo.min, TEXT_LENGTH.careMemo.max)
  @ApiProperty({
    example: '오늘은 두 마리만 왔어요',
    minLength: TEXT_LENGTH.careMemo.min,
    maxLength: TEXT_LENGTH.careMemo.max,
  })
  @IsString()
  content: string;
}

export class CareMemoDto {
  @ApiProperty()
  content: string;
}

export class PutFeedingSpotsSpotIdCareMemoResponseDto {
  @ApiProperty({ type: CareMemoDto, nullable: true })
  memo: CareMemoDto | null;
}
