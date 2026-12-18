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

import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

// ⚠️ 전역 검증 파이프(A TODO, main.ts)가 연결되기 전에는 아래 class-validator 표시가 실행되지 않아요.
//    그래서 정책 핵심 규칙(오늘 날짜 · 200자)은 서비스에서 직접 확인해요.

export class PutFeedingSpotsSpotIdCareMemoDto {
  @ApiProperty({ example: '2026-12-18' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  targetDate: string;
  @ApiProperty({ example: '오늘은 두 마리만 왔어요' })
  // TODO(A @GraphemeLength 구현 후): 200자 검사(이모지 1자)를 서비스의 countGraphemes에서 이 DTO로 옮기기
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
