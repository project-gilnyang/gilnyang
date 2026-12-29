// 담당 E · MY14·MY15 수호집사 초대 코드 (정책 05 §6.8)
import { ApiProperty } from '@nestjs/swagger';

// 요청 본문 없이 로그인한 수호집사에게 한 개만 발급한다.
export class PostMeInviteCodesResponseDto {
  @ApiProperty() code: string;
  @ApiProperty({ enum: ['UNUSED'] }) status: 'UNUSED';
  @ApiProperty({ minimum: 1, maximum: 3 }) issuedCount: number;
  @ApiProperty({ format: 'date-time', description: '발급 시각 (KST)' }) createdAt: string;
}
