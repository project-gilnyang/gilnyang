// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 콘텐츠 상세(A6-2 · A6-3 · A6-5 · A6-6) 응답
// 📍 이 파일: apps/server/src/admin/contents/dto/get-contents-type-id.dto.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — contents.controller.ts, contents.service.ts
// 📚 근거 — 03 §7, Figma 655:688 · 655:801 · 655:972 · 666:728
// ══════════════════════════════════════════════════════════════
// GET /api/admin/v1/contents/:type/:id | 가드 Adm
import { ApiProperty } from '@nestjs/swagger';
import { CONTENT_TYPES, type ContentType } from '../content-params.js';
import { CONTENT_STATUSES, type ContentStatus } from './get-contents-type.dto.js';

export class AdminCatContentDto {
  @ApiProperty()
  catalogNo: number;

  @ApiProperty()
  coatCode: string;

  @ApiProperty()
  attribute: string;

  @ApiProperty()
  earCut: string;

  @ApiProperty({ type: String, nullable: true })
  note: string | null;

  @ApiProperty()
  isRare: boolean;

  @ApiProperty()
  isFieldVerified: boolean;

  @ApiProperty()
  cutoutImageUrl: string;

  @ApiProperty({ type: String, nullable: true })
  artBgUrl: string | null;

  @ApiProperty({ type: String, nullable: true })
  bodyBgUrl: string | null;

  @ApiProperty()
  careCount: number;
}

export class AdminSpotSosDto {
  @ApiProperty({ enum: ['OPEN', 'ACCEPTED'] })
  status: 'OPEN' | 'ACCEPTED';

  @ApiProperty({ format: 'date', description: '급식 대상일' })
  targetDate: string;
}

export class AdminSpotContentDto {
  @ApiProperty({ type: String, nullable: true })
  memo: string | null;

  @ApiProperty({ description: '상세 주소 (A6-3은 잠금 없이 바로 표시)' })
  address: string;

  @ApiProperty()
  lat: number;

  @ApiProperty()
  lng: number;

  @ApiProperty({ type: [String], description: '사진 서명 URL(5분), 대표 사진부터' })
  imageUrls: string[];

  @ApiProperty()
  totalFeedCount: number;

  @ApiProperty({ type: AdminSpotSosDto, nullable: true })
  openSos: AdminSpotSosDto | null;
}

export class GetAdminContentResponseDto {
  @ApiProperty({ enum: CONTENT_TYPES })
  type: ContentType;

  @ApiProperty()
  id: number;

  @ApiProperty({ description: '냥이 이름 또는 밥자리 별칭' })
  name: string;

  @ApiProperty({ enum: CONTENT_STATUSES })
  status: ContentStatus;

  @ApiProperty()
  authorId: number;

  @ApiProperty({ type: String, nullable: true, description: '탈퇴한 사용자는 null' })
  authorNickname: string | null;

  @ApiProperty({
    enum: ['BUTLER', 'GUARDIAN_BUTLER'],
    nullable: true,
    description: '탈퇴한 사용자는 null',
  })
  authorRole: 'BUTLER' | 'GUARDIAN_BUTLER' | null;

  @ApiProperty()
  regionName: string;

  @ApiProperty({ type: String, format: 'date-time', description: '등록일시 (KST)' })
  createdAt: string;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date-time',
    description: '운영자가 숨긴 시각',
  })
  hiddenAt: string | null;

  @ApiProperty({ type: String, nullable: true, description: '숨긴 운영자 이메일' })
  hiddenByAdminEmail: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date-time',
    description: '작성자가 정지된 시각 (정지 중일 때만)',
  })
  authorSuspendedAt: string | null;

  @ApiProperty({ type: String, nullable: true, format: 'date-time', description: '삭제 시각' })
  deletedAt: string | null;

  @ApiProperty({ type: AdminCatContentDto, nullable: true, description: 'type이 cats일 때만' })
  cat: AdminCatContentDto | null;

  @ApiProperty({
    type: AdminSpotContentDto,
    nullable: true,
    description: 'type이 feeding-spots일 때만',
  })
  spot: AdminSpotContentDto | null;
}
