// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Swagger 문서에 올리는 공통 오류 응답 모양
// 📍 이 파일: apps/server/src/common/swagger/error-response.dto.ts
// 🔨 상태: 구현(2026-12-20) — 실제로 오류를 만드는 곳은 common/filters/http-exception.filter.ts예요.
// 🔗 협력 및 연결 — swagger.ts(문서 components에 등록), common/filters/http-exception.filter.ts.
// 📚 근거 — 06 §1.3(오류 응답 형식), 01 §5(maintenanceGuard 503 본문), 07 §9 #2.
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    오류 응답 모양을 "Swagger 문서용 클래스"로 적어 둬요. 이 클래스는 서버 동작에는 쓰이지 않고,
//    문서(JSON)에 `ErrorResponseDto`·`MaintenanceErrorResponseDto`로 올라가서
//    orval이 프론트용 타입으로 바꿔 줘요. 그래서 프론트는 오류 본문 타입을 손으로 쓰지 않아도 돼요.
//
// ⚠️ 필터를 바꾸면 여기도 같이 맞춰요. (필터 쪽 `ErrorBody`와 같은 모양이에요.)

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** 모든 오류 응답의 기본 모양. 서버가 오류를 돌려줄 때는 항상 `code`와 `message`가 있어요. */
export class ErrorResponseDto {
  @ApiProperty({
    example: 'STATE_CHANGED',
    description: '오류 종류. 프론트는 문구 대신 이 값으로 분기해요.',
  })
  code!: string;

  @ApiProperty({
    example: '상태가 바뀌었어요. 다시 확인해 주세요.',
    description: '사용자에게 보여 줄 문구',
  })
  message!: string;

  @ApiPropertyOptional({
    type: [String],
    description:
      '입력값 검증 실패(400 `VALIDATION_FAILED`)일 때만 있어요. 어떤 값이 틀렸는지 적혀 있어요.',
  })
  errors?: string[];
}

/** 점검 중(503) 응답. 점검 화면에 시간과 안내 문구를 보여 주려고 추가 필드가 있어요(01 §5). */
export class MaintenanceErrorResponseDto {
  @ApiProperty({ example: 'MAINTENANCE' })
  code!: string;

  @ApiProperty({ example: '서비스 점검 중이에요.' })
  message!: string;

  @ApiProperty({ example: '2026-12-10T02:00:00+09:00', description: '점검 시작 시각' })
  startAt!: string;

  @ApiProperty({ example: '2026-12-10T04:00:00+09:00', description: '점검 종료 시각' })
  endAt!: string;
}
