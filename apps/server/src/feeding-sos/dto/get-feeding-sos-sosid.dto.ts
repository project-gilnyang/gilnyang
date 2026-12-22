// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/feeding-sos/dto/get-feeding-sos-sosid.dto.ts
// 🔨 상태: 구현(2026-12-21) — 응답 DTO(SosDetailResponseDto, SOS API 7개가 같이 씀).
//    2026-12-22: Figma 상세 화면에 맞춰 밥자리 카드(state · 구+동 · 주소 · 좌표 · 사진)와 수락자 닉네임 추가.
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
  @ApiProperty({
    enum: ['VISIBLE', 'DELETED', 'HIDDEN'],
    description:
      '카드 상태. DELETED = 삭제된 밥자리(㊱), HIDDEN = 운영자 숨김으로 볼 수 없는 밥자리(㊱-1, 작성자 본인은 VISIBLE)',
  })
  state: 'VISIBLE' | 'DELETED' | 'HIDDEN';
  @ApiProperty({
    type: String,
    nullable: true,
    example: '마포구 연남동',
    description: '구+동. VISIBLE이 아니면 null',
  })
  regionName: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    example: '서울 마포구 연남동 224-12',
    description:
      '상세 주소. 볼 수 있는 사람 모두에게(급식하러 가야 해서 정책 03 §6.4의 예외). VISIBLE이 아니면 null',
  })
  address: string | null;
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 37.5635,
    description: 'VISIBLE이 아니면 null',
  })
  lat: number | null;
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 126.9235,
    description: 'VISIBLE이 아니면 null',
  })
  lng: number | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: '첫 번째 사진의 5분 서명 URL. VISIBLE이 아니거나 사진이 없으면 null',
  })
  imageUrl: string | null;
}

// SOS API 7개가 모두 이 모양을 돌려줘요. 시각은 KST(+09:00).
export class SosDetailResponseDto {
  @ApiProperty({ example: 77 })
  id: number;
  @ApiProperty({ type: SosSpotDto })
  spot: SosSpotDto;
  @ApiProperty({ example: '길냥이', description: '닉네임이 없으면 빈 문자열' })
  requesterNickname: string;
  @ApiProperty({
    type: String,
    nullable: true,
    example: '연남_대장집사',
    description: '수락자 닉네임(⑧-2 · ⑱ · ⑲). 수락자가 없으면 null, 닉네임이 없으면 빈 문자열',
  })
  acceptorNickname: string | null;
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
