// 담당 E · A7 운영자 초대 코드
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { GraphemeLength } from '../../../common/decorators/grapheme-length.decorator.js';

const STATUSES = ['UNUSED', 'USED', 'REVOKED'] as const;
type Status = (typeof STATUSES)[number];

export class GetAdminInviteCodesQueryDto {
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

  @ApiPropertyOptional({ enum: STATUSES })
  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;

  @ApiPropertyOptional({
    description: '코드·메모·사용한 사람 닉네임 부분 검색 (앞뒤 공백 제외 최대 40자)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @GraphemeLength(0, 40)
  q?: string;
}

export class AdminInviteCodeUserDto {
  @ApiProperty() userId: number;
  @ApiProperty({ type: String, nullable: true, description: '탈퇴한 사용자는 null' }) nickname:
    string | null;
}
export class AdminInviteCodeItemDto {
  @ApiProperty() id: number;
  @ApiProperty() code: string;
  @ApiProperty({ enum: STATUSES }) status: Status;
  @ApiProperty({ type: String, nullable: true }) memo: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt: string;
  @ApiProperty({ type: AdminInviteCodeUserDto, nullable: true })
  usedBy: AdminInviteCodeUserDto | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) usedAt: string | null;
}
export class GetAdminInviteCodesResponseDto {
  @ApiProperty({ type: [AdminInviteCodeItemDto] }) items: AdminInviteCodeItemDto[];
  @ApiProperty({ description: '검색·필터 적용 후 전체 건수' }) totalCount: number;
}
