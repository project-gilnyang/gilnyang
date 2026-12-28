// 담당 E · A2 목록. PENDING과 페이지 크기 20은 서버에서 고정한다.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class GetAdminGuardianApplicationsQueryDto {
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
      '신청자가 현재 수호집사인지 여부. 표시 여부는 팀 결정 전, 승인 가능 여부는 D 함수가 판단',
  })
  isAlreadyGuardian: boolean;
}

export class AdminGuardianApplicationItemDto extends AdminGuardianApplicantDto {
  @ApiProperty({ minimum: 0, description: '현재 신청보다 먼저 제출한 같은 사용자의 신청 수' })
  previousApplicationCount: number;
}

export class GetAdminGuardianApplicationsResponseDto {
  @ApiProperty({ type: [AdminGuardianApplicationItemDto] })
  items: AdminGuardianApplicationItemDto[];

  @ApiProperty({ description: '심사 중인 전체 신청 수' })
  totalCount: number;
}
