// 👤 담당: E — A4 목록. 작성자는 최초 등록한 운영자의 이메일이에요.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class GetAdminNoticesQueryDto {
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

export class AdminNoticeItemDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ format: 'date-time', description: '게시일시 (KST)' })
  createdAt: string;

  @ApiProperty()
  authorEmail: string;
}

export class GetAdminNoticesResponseDto {
  @ApiProperty({ type: [AdminNoticeItemDto] })
  items: AdminNoticeItemDto[];

  @ApiProperty({ description: '삭제된 공지를 제외한 전체 건수' })
  totalCount: number;
}
