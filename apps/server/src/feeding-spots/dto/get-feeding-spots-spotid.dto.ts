// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 응답 DTO
// 📍 이 파일: apps/server/src/feeding-spots/dto/get-feeding-spots-spotid.dto.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — spot-detail.service.ts, feeding-spots.controller.ts. view · sos 값은 D(feeding-sos.types.ts)의 계약이에요.
// 📚 근거 — 03 §6.4(이웃 응답에 address 없음, 좌표는 제공) · §6.9(view) · §8.3(응답 예시).
//
// GET /api/v1/feeding-spots/:spotId | 가드 M, A, G, S
// isDeleted · lat · lng · authorNickname · createdAt · deletedAt는 §8.3 예시에 없는 값이에요(㉞ 구분, §6.4 좌표, Figma ⑥ · ⑩ · ㉞ 표시).
// ══════════════════════════════════════════════════════════════
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { SosStatus, SosTimeSlot, SpotSosView } from '../../feeding-sos/feeding-sos.types.js';

const SPOT_SOS_VIEWS: SpotSosView[] = [
  'OWNER_HIDDEN',
  'OWNER_NO_SOS',
  'OWNER_OPEN',
  'OWNER_ACCEPTED',
  'NEIGHBOR_OPEN',
  'NEIGHBOR_MINE_ACCEPTED',
  'NEIGHBOR_MINE_COMPLETED',
  'NEIGHBOR_OTHER',
  'NEIGHBOR_NO_SOS',
];
const SOS_STATUSES: SosStatus[] = ['OPEN', 'ACCEPTED', 'COMPLETED', 'CLOSED', 'EXPIRED'];
const SOS_TIME_SLOTS: SosTimeSlot[] = ['MORNING', 'EVENING', 'ANY'];

export class SpotDetailSosDto {
  @ApiProperty({ example: 77 })
  id!: number;

  @ApiProperty({ enum: SOS_STATUSES, example: 'OPEN' })
  status!: SosStatus;

  @ApiProperty({ description: '대상일 (KST, YYYY-MM-DD)', example: '2026-12-24' })
  targetDate!: string;

  @ApiProperty({ enum: SOS_TIME_SLOTS, example: 'EVENING' })
  timeSlot!: SosTimeSlot;
}

export class GetFeedingSpotsSpotidResponseDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ description: '내가 등록한 밥자리인가' })
  isMine!: boolean;

  @ApiProperty({ description: '삭제한 내 밥자리(읽기 전용)인가' })
  isDeleted!: boolean;

  @ApiProperty({ example: '연남동 놀이터 뒤' })
  alias!: string;

  @ApiProperty({ type: String, nullable: true, example: '오후 6시쯤 자주 와요' })
  memo!: string | null;

  @ApiProperty({ description: '구 + 동', example: '마포구 연남동' })
  regionName!: string;

  @ApiPropertyOptional({ description: '상세 주소. 작성자에게만 있어요.' })
  address?: string;

  @ApiProperty({ example: 37.5612 })
  lat!: number;

  @ApiProperty({ example: 126.9237 })
  lng!: number;

  @ApiProperty({ description: '관리 집사(작성자) 닉네임', example: '연남_대장집사' })
  authorNickname!: string;

  @ApiProperty({ description: '등록 시각 (KST)', example: '2026-10-20T09:00:00+09:00' })
  createdAt!: string;

  @ApiProperty({ type: String, nullable: true, description: '삭제 시각 (KST)' })
  deletedAt!: string | null;

  @ApiPropertyOptional({
    type: [String],
    description: '사진 S3 키(photos와 같은 순서). 작성자에게만 있어요.',
  })
  imageKeys?: string[];

  @ApiProperty({ type: [String], description: '사진 서명 URL (5분), 첫 장이 대표' })
  photos!: string[];

  @ApiProperty({ description: '누적 급식 수', example: 41 })
  totalFeedCount!: number;

  @ApiProperty({
    type: String,
    enum: SPOT_SOS_VIEWS,
    nullable: true,
    description: '아래 버튼을 정하는 값. 삭제한 밥자리면 null',
  })
  view!: SpotSosView | null;

  @ApiProperty({ type: SpotDetailSosDto, nullable: true })
  sos!: SpotDetailSosDto | null;
}
