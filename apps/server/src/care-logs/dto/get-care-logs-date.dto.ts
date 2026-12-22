// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/care-logs/dto/get-care-logs-date.dto.ts
// 🔨 상태: 구현(2026-12-18) — 요청 쿼리 DTO · 응답 DTO(정책 04 §8.4 예시 모양). · 카드 isHiddenByAdmin · imageUrl 추가(2026-12-22).
// 🔗 협력 및 연결 — delete-feeding-spots-spotid-care-log.dto.ts, get-care-logs-calendar.dto.ts, post-feeding-spots-spotid-care-log.dto.ts, put-feeding-spots-spotid-care-memo.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/care-logs?date= | 가드 M, A, G, S
// 그날 밥자리 · 급식 상태 · 메모 · `hasEverCreatedSpot`
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

import { CareLogDto } from './post-feeding-spots-spotid-care-log.dto.js';
import { CareMemoDto } from './put-feeding-spots-spotid-care-memo.dto.js';

// 요청: ?date=YYYY-MM-DD. 과거 · 미래 날짜도 볼 수 있어서 "오늘인지"는 검사하지 않아요.
// class-validator 표시(@Matches 등)는 "들어오는 요청"을 검사할 때만 써요. 응답 DTO에는 @ApiProperty만 붙여요.
export class GetCareLogsQueryDto {
  @ApiProperty({ example: '2026-12-03' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;
}

/** 그날 존재했던 내 밥자리 한 개. careLog · memo는 PUT · POST 응답과 같은 모양을 다시 써요. */
export class CareLogsDaySpotDto {
  @ApiProperty({ example: 12 })
  spotId: number;

  @ApiProperty({ example: '연남동 놀이터 뒤' })
  alias: string;

  @ApiProperty({ description: '지금 삭제된 밥자리인가요? (과거 날짜의 삭제 배지)' })
  isDeleted: boolean;

  @ApiProperty({
    description: '운영자가 숨긴 밥자리인가요? (숨김 배지 ㊲-10, 기록 · 메모는 계속 가능)',
  })
  isHiddenByAdmin: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: '첫 번째 사진의 5분 서명 URL (사진이 없으면 null)',
    example: 'https://...',
  })
  imageUrl: string | null;

  @ApiProperty({ type: CareLogDto, nullable: true })
  careLog: CareLogDto | null;

  @ApiProperty({ type: CareMemoDto, nullable: true })
  memo: CareMemoDto | null;
}

// CareLogsDaySpotDto를 쓰니까 그 아래에 둬요(위에 두면 실행할 때 아직 없는 클래스라 오류가 나요).
export class GetCareLogsResponseDto {
  @ApiProperty({ example: '2026-12-03' })
  date: string;

  @ApiProperty({
    description: '삭제된 것까지 포함해 밥자리를 한 번이라도 만들었나요? (false면 ㊶)',
  })
  hasEverCreatedSpot: boolean;

  @ApiProperty({ type: [CareLogsDaySpotDto] })
  spots: CareLogsDaySpotDto[];
}
