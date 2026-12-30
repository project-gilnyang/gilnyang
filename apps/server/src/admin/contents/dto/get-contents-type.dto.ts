// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 콘텐츠 목록(A6 · A6-1) 요청 · 응답
// 📍 이 파일: apps/server/src/admin/contents/dto/get-contents-type.dto.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — contents.controller.ts, contents.service.ts
// 📚 근거 — 03 §7 · §8.2, Figma 654:688 · 654:849
// ══════════════════════════════════════════════════════════════
// GET /api/admin/v1/contents/:type | 가드 Adm
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** 화면의 상태 배지. `DELETED`는 밥자리에만 있어요. */
export const CONTENT_STATUSES = ['VISIBLE', 'HIDDEN', 'SUSPENDED_HIDDEN', 'DELETED'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export class GetAdminContentsQueryDto {
  @ApiPropertyOptional({
    enum: CONTENT_STATUSES,
    description: '상태 필터 (없으면 전체). DELETED는 feeding-spots에서만 쓸 수 있어요.',
  })
  @IsOptional()
  @IsIn(CONTENT_STATUSES)
  status?: ContentStatus;

  @ApiPropertyOptional({
    maxLength: 40,
    description: '이름(밥자리는 별칭) · 작성자 닉네임 · 동네 검색 (부분 일치, 대소문자 무시)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(40)
  q?: string;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 2147483647,
    description: '작성자 필터 (A3의 `콘텐츠에서 보기`)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  userId?: number;

  @ApiPropertyOptional({
    default: 1,
    minimum: 1,
    maximum: Number.MAX_SAFE_INTEGER,
    description: '페이지 번호 (20건 고정)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  page?: number;
}

export class AdminContentListItemDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ description: '냥이 이름 또는 밥자리 별칭' })
  name: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: '냥이는 누끼 사진, 밥자리는 대표 사진의 서명 URL(5분)',
  })
  thumbnailUrl: string | null;

  @ApiProperty()
  authorId: number;

  @ApiProperty({ type: String, nullable: true, description: '탈퇴한 사용자는 null' })
  authorNickname: string | null;

  @ApiProperty({ description: '동네 (동 단위)' })
  regionName: string;

  @ApiProperty({ type: String, format: 'date-time', description: '등록일시 (KST)' })
  createdAt: string;

  @ApiProperty({ enum: CONTENT_STATUSES })
  status: ContentStatus;

  @ApiProperty({ type: Number, nullable: true, description: '안부 챙김 수 (냥이만)' })
  careCount: number | null;

  @ApiProperty({
    enum: ['OPEN', 'ACCEPTED'],
    nullable: true,
    description: '진행 중 SOS (밥자리만, 없으면 null)',
  })
  openSosStatus: 'OPEN' | 'ACCEPTED' | null;
}

export class GetAdminContentsResponseDto {
  @ApiProperty({ type: [AdminContentListItemDto] })
  items: AdminContentListItemDto[];

  @ApiProperty({ description: '필터를 적용한 전체 건수' })
  totalCount: number;
}
