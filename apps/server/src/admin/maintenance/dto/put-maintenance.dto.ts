// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/maintenance/dto/put-maintenance.dto.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — maintenance.controller.ts(요청 본문), maintenance.service.ts(시각 순서 검사·저장), get-maintenance.dto.ts(응답)
// 📚 근거 — 01 §7.3(`A5`: 안내 문구 최대 100자·비우면 기본 문구·시작/종료는 둘 다 있을 때만 표시), 00 §9(이모지 길이는 GraphemeLength)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일
//   `PUT /api/admin/v1/maintenance`가 받을 "요청 본문의 모양과 검사 규칙"이에요.
//   PUT은 설정 전체를 덮어쓰는 요청이라 네 필드를 **모두 보내야** 해요(값이 없으면 `null`을 보내요).
//
//   { "isActive": true,
//     "startAt": "2026-12-24T02:00:00+09:00",   // 없으면 null
//     "endAt":   "2026-12-24T04:00:00+09:00",   // 없으면 null
//     "message": "서버 점검 중이에요." }          // 비우면 null 또는 빈 문자열 → 기본 문구
//
// 검사 규칙 (class-validator, 어긋나면 서버가 400 VALIDATION_FAILED)
//   - isActive : true/false
//   - startAt·endAt : 시간대(`+09:00` 또는 `Z`)가 붙은 ISO 문자열 또는 null.
//       시간대가 없으면 서버(UTC)가 한국 시간으로 잘못 읽을 수 있어서 막아요.
//   - message : 문자열 또는 null, 이모지 1개를 1자로 세어 0~100자(`GraphemeLength`).
//       칸이 TEXT라 DB는 길이를 막아 주지 않아요. 이 검사가 유일한 방어선이에요.
//   - 시작/종료의 앞뒤 순서는 필드 두 개를 함께 봐야 해서 service에서 검사해요.
import { TEXT_LENGTH } from '@gilnyang/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsISO8601, IsString, Matches, ValidateIf } from 'class-validator';
import { GraphemeLength } from '../../../common/decorators/grapheme-length.decorator.js';

/** 시간대 표시(`Z` 또는 `+09:00`)가 끝에 붙어 있는지 확인하는 규칙이에요. */
const HAS_TIME_ZONE = /(Z|[+-]\d{2}:\d{2})$/;
const TIME_ZONE_MESSAGE = '시각에는 시간대(+09:00)가 붙어 있어야 해요.';

export class PutMaintenanceDto {
  @ApiProperty({ description: '점검 켜기(true)·끄기(false). 저장하면 즉시 적용돼요.' })
  @IsBoolean()
  isActive: boolean;

  @ApiProperty({
    nullable: true,
    type: String,
    example: '2026-12-24T02:00:00+09:00',
    description:
      '점검 시작 시각(시간대 포함). 없으면 null. 화면의 시간 상자는 시작·종료가 둘 다 있을 때만 보여요.',
  })
  @ValidateIf((_dto, value: unknown) => value !== null) // null이면 아래 검사를 건너뛰어요(없다는 뜻).
  @IsISO8601({ strict: true }) //-> 날짜 양식 맞는지 검증, strict: true 는 달력에 없는 날짜도 걸러냄
  @Matches(HAS_TIME_ZONE, { message: TIME_ZONE_MESSAGE }) //-> @Matches(정규식, { message }) 정규식에 맞는지 검사하고 message는 틀랄때 보여줄 문구
  startAt: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    example: '2026-12-24T04:00:00+09:00',
    description: '점검 종료 시각(시간대 포함). 없으면 null. 시작보다 앞설 수 없어요.',
  })
  @ValidateIf((_dto, value: unknown) => value !== null) //조건에 맞을 경우 아래의 검사를 건너뜀, 즉 빈값이 들어오면 검사를 건너뜀
  @IsISO8601({ strict: true })
  @Matches(HAS_TIME_ZONE, { message: TIME_ZONE_MESSAGE })
  endAt: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    example: '서버 점검 중이에요.',
    description: '안내 문구 0~100자(이모지 1자). 비우거나 null이면 기본 문구가 나와요.',
  })
  @ValidateIf((_dto, value: unknown) => value !== null)
  @IsString()
  @GraphemeLength(TEXT_LENGTH.maintenanceMessage.min, TEXT_LENGTH.maintenanceMessage.max)
  message: string | null;
}
