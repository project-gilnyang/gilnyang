// 👤 담당: E — MY9-3. 작성자 정보는 어드민에서만 내려요.
import { ApiProperty } from '@nestjs/swagger';
import { NoticeSummaryDto } from './get-notices.dto.js';

export class GetNoticeResponseDto extends NoticeSummaryDto {
  @ApiProperty({ description: 'HTML로 해석하지 않는 원문' })
  content: string;
}
