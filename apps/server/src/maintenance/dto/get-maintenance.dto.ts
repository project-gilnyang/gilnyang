// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/maintenance/dto/get-maintenance.dto.ts
// 🔨 상태: 구현 (2026-12-22)
// 🔗 협력 및 연결 — maintenance.controller.ts가 응답 타입으로, maintenance.service.ts가 반환 타입으로 써요.
// 📚 근거 — 01 §8 `GET /api/v1/maintenance` 응답 예시, ERD `maintenance_settings`(§3 ⑲).
// 🧭 참고할 완성 코드 — users/dto/get-me.dto.ts (같은 방식의 "응답 DTO")
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일
//   `GET /api/v1/maintenance`가 돌려줄 "응답의 모양"을 클래스로 적어요.
//   이 클래스는 두 곳에서 쓰여요.
//     1) Swagger 문서(/docs/user)에 응답 모양이 나와요  →  @ApiProperty 데코레이터
//     2) 프론트의 자동 생성 훅(orval)이 이 모양으로 타입을 만들어요
//   요청 본문이 없는 GET이라 class-validator(@IsString 등)는 쓰지 않아요(get-me.dto.ts와 같아요).
//
// 정책의 응답 예시 (01 §8)
//   {
//     "isActive": true,
//     "startAt": "2026-12-10T02:00:00+09:00",
//     "endAt":   "2026-12-10T04:00:00+09:00",
//     "message": null
//   }
//
// TODO 1) `GetMaintenanceResponseDto` 클래스를 만들고 export 하세요.

import { ApiProperty } from '@nestjs/swagger';

export class GetMaintenanceResponseDto {
  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ nullable: true, type: String, example: '2026-12-22T02:00:00+09:00' })
  startAt: string | null;

  @ApiProperty({ nullable: true, type: String, example: '2026-12-22T02:00:00+09:00' })
  endAt: string | null;

  @ApiProperty({ nullable: true, type: String, example: '지금은 점검 중입니다.' })
  message: string | null;
}
