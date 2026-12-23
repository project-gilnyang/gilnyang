// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/get-guardian-applications-me.dto.ts
// 🔨 상태: 구현(2026-12-23). 응답 칸은 Figma 접수 완료 화면 기준(정책에 응답 모양 없음).
// 🔗 협력 및 연결 — post-guardian-applications.dto.ts(같은 GuardianApplicationDto를 돌려줌)
// 📚 근거 — 04 §6.16 · §8.3 #14, Figma 승급 B 접수 완료 99:149(동네 1곳) · 103:2(2곳)
//
// GET /api/v1/guardian/applications/me | 가드 M, A
// 내 심사 중 신청. 없으면 application: null (반려 · 승인된 신청은 돌려주지 않아요 — MY 콜아웃은 A의 GET /me)

import { ApiProperty } from '@nestjs/swagger';

export class ApplicationNeighborhoodDto {
  @ApiProperty({ enum: [1, 2], description: '거점 번호' })
  slot: number;

  @ApiProperty({ example: '마포구 연남동' })
  regionName: string;
}

export class GuardianApplicationDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ enum: ['PENDING'], description: '심사 상태(이 API는 심사 중만 돌려줘요)' })
  status: 'PENDING';

  @ApiProperty({ example: '2026-11-26T14:03:00+09:00', description: '신청 일시(KST)' })
  createdAt: string;

  @ApiProperty({ type: [ApplicationNeighborhoodDto], description: 'slot 순서' })
  neighborhoods: ApplicationNeighborhoodDto[];

  @ApiProperty({ example: 2, description: '첨부 증빙 사진 수' })
  imageCount: number;
}

export class GetGuardianApplicationsMeResponseDto {
  @ApiProperty({ type: GuardianApplicationDto, nullable: true })
  application: GuardianApplicationDto | null;
}
