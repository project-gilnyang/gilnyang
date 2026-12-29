// 담당 E · A7 운영자 초대 코드
import { TEXT_LENGTH } from '@gilnyang/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsString, Max, Min, ValidateIf } from 'class-validator';
import { GraphemeLength } from '../../../common/decorators/grapheme-length.decorator.js';

export class PostAdminInviteCodesBatchDto {
  @ApiProperty({ minimum: 1, maximum: 10 })
  @IsInt()
  @Min(1)
  @Max(10)
  count: number;

  @ApiPropertyOptional({ description: '발급 대상 메모 (최대 30자, 공백만 입력하면 미지정)' })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString()
  @GraphemeLength(TEXT_LENGTH.inviteCodeMemo.min, TEXT_LENGTH.inviteCodeMemo.max)
  memo?: string;
}
export class PostAdminInviteCodesBatchResponseDto {
  @ApiProperty({ minimum: 1, maximum: 10 }) count: number;
}
