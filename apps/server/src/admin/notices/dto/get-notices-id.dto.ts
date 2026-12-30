// 👤 담당: E — A4-2 상세 및 수정 폼 초기값
import { ApiProperty } from '@nestjs/swagger';
import { AdminNoticeItemDto } from './get-notices.dto.js';

export class GetAdminNoticeResponseDto extends AdminNoticeItemDto {
  @ApiProperty()
  content: string;
}
