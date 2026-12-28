// 👤 담당: E — MY9-1. 활동 탭과 같은 ID 커서로 다음 묶음을 읽어요.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class GetNoticesQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 2147483647, description: '이전 응답의 nextCursor' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  cursor?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class NoticeSummaryDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ format: 'date-time', description: '게시일시 (KST)' })
  createdAt: string;
}

export class NoticeItemDto extends NoticeSummaryDto {
  @ApiProperty({ description: '현재 사용자의 공지 읽음 기록 존재 여부' })
  isRead: boolean;
}

export class GetNoticesResponseDto {
  @ApiProperty({ type: [NoticeItemDto] })
  items: NoticeItemDto[];

  @ApiProperty({ type: Number, nullable: true, description: '다음 묶음이 있으면 마지막 공지 ID' })
  nextCursor: number | null;
}
