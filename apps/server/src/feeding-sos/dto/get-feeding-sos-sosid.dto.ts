// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/feeding-sos/dto/get-feeding-sos-sosid.dto.ts
// 🔨 상태: 구현(2026-12-21) — 응답 DTO(SosDetailResponseDto, SOS API 7개가 같이 씀).
// 🔗 협력 및 연결 — post-feeding-sos-sosid-accept.dto.ts, post-feeding-sos-sosid-cancel-complete.dto.ts, post-feeding-sos-sosid-close.dto.ts, post-feeding-sos-sosid-complete.dto.ts, post-feeding-sos-sosid-give-up.dto.ts, post-feeding-spots-spotid-sos.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/feeding-sos/:sosId | 가드 M, A, G, S
// 상세 (`canView` + 수락자 예외, `㊱` · `㊱-1` · `㉟`)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiProperty } from '@nestjs/swagger';

export class SosSpotDto {
  @ApiProperty({ example: 12 })
  id: number;
  @ApiProperty({ example: '연남동 놀이터 뒤' })
  alias: string;
}

// SOS API 7개가 모두 이 모양을 돌려줘요. 시각은 KST(+09:00).
export class SosDetailResponseDto {
  @ApiProperty({ example: 77 })
  id: number;
  @ApiProperty({ type: SosSpotDto })
  spot: SosSpotDto;
  @ApiProperty({ example: '길냥이', description: '닉네임이 없으면 빈 문자열' })
  requesterNickname: string;
  @ApiProperty({ example: '2026-12-04', description: '대상일(KST 날짜)' })
  targetDate: string;
  @ApiProperty({ enum: ['MORNING', 'AFTERNOON', 'EVENING', 'ANY'] })
  timeSlot: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'ANY';
  @ApiProperty({ example: '사료는 문 옆 통에 있어요. 물도 갈아 주세요.' })
  memo: string;
  @ApiProperty({ enum: ['OPEN', 'ACCEPTED', 'COMPLETED', 'CLOSED', 'EXPIRED'] })
  status: 'OPEN' | 'ACCEPTED' | 'COMPLETED' | 'CLOSED' | 'EXPIRED';
  @ApiProperty({ enum: ['OWNER_CLOSED', 'SPOT_DELETED', 'ADMIN_ACTION'], nullable: true })
  closeReason: 'OWNER_CLOSED' | 'SPOT_DELETED' | 'ADMIN_ACTION' | null;
  @ApiProperty({
    enum: ['REQUESTER', 'ACCEPTOR', 'NEIGHBOR'],
    description: '보는 사람이 이 SOS에서 누구인지',
  })
  viewerRole: 'REQUESTER' | 'ACCEPTOR' | 'NEIGHBOR';
  @ApiProperty({ type: String, example: '2026-12-04T09:10:00+09:00', nullable: true })
  acceptedAt: string | null;
  @ApiProperty({ type: String, example: '2026-12-04T18:40:00+09:00', nullable: true })
  completedAt: string | null;
  @ApiProperty({ example: '2026-12-03T21:00:00+09:00' })
  createdAt: string;
}
