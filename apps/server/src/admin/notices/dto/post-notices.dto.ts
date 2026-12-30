// 👤 담당: E — A4-1. 공백만 거르고 나머지는 줄바꿈과 앞뒤 공백까지 그대로 보존해요.
import { TEXT_LENGTH } from '@gilnyang/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';
import { GraphemeLength } from '../../../common/decorators/grapheme-length.decorator.js';

// 문자열 길이 대신 countGraphemes로 검사해요. OpenAPI maxLength도 복합 이모지를 여러 자로 세므로 쓰지 않아요.
export class PostNoticeDto {
  @ApiProperty({ description: '제목 1~40자 (이모지 1자, 공백만 입력 불가)' })
  @IsString()
  @Matches(/\S/u, { message: '제목을 입력해 주세요.' })
  @GraphemeLength(TEXT_LENGTH.noticeTitle.min, TEXT_LENGTH.noticeTitle.max)
  title: string;

  @ApiProperty({ description: '본문 1~2000자 (이모지 1자, 공백만 입력 불가, 일반 텍스트)' })
  @IsString()
  @Matches(/\S/u, { message: '본문을 입력해 주세요.' })
  @GraphemeLength(TEXT_LENGTH.noticeBody.min, TEXT_LENGTH.noticeBody.max)
  content: string;
}

export class NoticeIdResponseDto {
  @ApiProperty()
  id: number;
}
