// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/feeding-sos/dto/post-feeding-spots-spotid-sos.dto.ts
// 🔨 상태: 구현(2026-12-21) — 요청 DTO. 응답은 SosDetailResponseDto(get-feeding-sos-sosid.dto.ts).
// 🔗 협력 및 연결 — get-feeding-sos-sosid.dto.ts, post-feeding-sos-sosid-accept.dto.ts, post-feeding-sos-sosid-cancel-complete.dto.ts, post-feeding-sos-sosid-close.dto.ts, post-feeding-sos-sosid-complete.dto.ts, post-feeding-sos-sosid-give-up.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S
// SOS 작성 (밥자리당 활성 1개 · 오늘~다음 주 일요일 · 지난 시간대 `400` · 3km 이웃 알림)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { TEXT_LENGTH } from '@gilnyang/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsString, Matches } from 'class-validator';

import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

// 형식(날짜 모양 · 시간대 값 · 글자 수)은 전역 검증 파이프가 이 DTO로 확인해요(맞지 않으면 400).
// "오늘~다음 주 일요일인지 · 지난 시간대인지"는 요청 시각에 따라 달라서 서비스에서 확인해요.

export class PostFeedingSpotsSpotIdSosDto {
  // 없는 날짜(2026-02-30 등)도 막아요(strict).
  @ApiProperty({ example: '2026-12-04' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  targetDate: string;

  @ApiProperty({ enum: ['MORNING', 'AFTERNOON', 'EVENING', 'ANY'] })
  @IsIn(['MORNING', 'AFTERNOON', 'EVENING', 'ANY'])
  timeSlot: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'ANY';

  // 이모지 1개는 1자로 세요(countGraphemes).
  @GraphemeLength(TEXT_LENGTH.sosMemo.min, TEXT_LENGTH.sosMemo.max)
  @ApiProperty({
    example: '사료는 문 옆 통에 있어요. 물도 갈아 주세요.',
    minLength: TEXT_LENGTH.sosMemo.min,
    maxLength: TEXT_LENGTH.sosMemo.max,
  })
  @IsString()
  memo: string;
}
