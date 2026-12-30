// 담당 E · A2 목록. 기본값은 심사 중, 페이지 크기는 20건 고정.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import { GraphemeLength } from '../../../common/decorators/grapheme-length.decorator.js';

export const statuses = ['PENDING', 'APPROVED', 'REJECTED'] as const;
const filters = [...statuses, 'ALL'] as const;

export class GetAdminGuardianApplicationsQueryDto {
  @ApiPropertyOptional({ enum: filters, default: 'PENDING' })
  @IsOptional()
  @IsIn(filters)
  status?: (typeof filters)[number];

  @ApiPropertyOptional({ description: '닉네임 부분 검색 (앞뒤 공백 제외 최대 40자)' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @GraphemeLength(0, 40)
  q?: string;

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

export class AdminGuardianApplicantDto {
  @ApiProperty({ description: '승급 신청 ID' })
  id: number;

  @ApiProperty({ description: '신청자 ID (A3 사용자 상세)' })
  userId: number;

  @ApiProperty({ type: String, nullable: true })
  nickname: string | null;

  @ApiProperty({ format: 'date-time', description: '신청 일시 (KST)' })
  createdAt: string;

  @ApiProperty({
    description:
      '신청자가 현재 수호집사인지 여부. 목록에서는 심사 중인 신청에만 표시, 승인 가능 여부는 D 함수가 판단',
  })
  isAlreadyGuardian: boolean;
}

export class AdminGuardianApplicationItemDto extends AdminGuardianApplicantDto {
  @ApiProperty({ minimum: 0, description: '현재 신청보다 먼저 제출한 같은 사용자의 신청 수' })
  previousApplicationCount: number;

  @ApiProperty({ enum: statuses })
  status: (typeof statuses)[number];

  @ApiProperty({ type: [String], description: '신청 당시 활동 동네 이름 (slot 순)' })
  neighborhoods: string[];

  @ApiProperty({ minimum: 0, description: '증빙 사진 수' })
  imageCount: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: '처리 일시 (KST)',
  })
  reviewedAt: string | null;
}

export class GetAdminGuardianApplicationsResponseDto {
  @ApiProperty({ type: [AdminGuardianApplicationItemDto] })
  items: AdminGuardianApplicationItemDto[];

  @ApiProperty({ description: '필터와 검색에 맞는 전체 건수' })
  totalCount: number;

  @ApiProperty({ description: '필터와 검색에 관계없는 전체 심사 대기 건수' })
  pendingCount: number;
}
