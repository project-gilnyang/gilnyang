// 담당 E · MY14·MY15 수호집사 초대 코드 (정책 05 §6.8)
import { ApiProperty } from '@nestjs/swagger';

export class MyInviteCodeItemDto {
  @ApiProperty() code: string;
  @ApiProperty({ enum: ['UNUSED', 'USED'] }) status: 'UNUSED' | 'USED';
  @ApiProperty({ format: 'date-time', description: '발급 시각 (KST)' }) createdAt: string;
}

export class GetMeInviteCodesResponseDto {
  @ApiProperty({
    type: [MyInviteCodeItemDto],
    description: '본인이 발급한 순서. 사용한 회원 정보는 제공하지 않는다.',
  })
  items: MyInviteCodeItemDto[];
  @ApiProperty({ minimum: 0, maximum: 3, description: '사용된 코드를 포함한 평생 누적 발급 수' })
  issuedCount: number;
}
