// 담당 E · A2-1. A3에서 연결된 신청이 처리된 뒤에도 상태와 이력을 확인할 수 있다.
import { ApiProperty } from '@nestjs/swagger';
import { AdminGuardianApplicantDto, statuses } from './get-guardian-applications.dto.js';

type ApplicationStatus = (typeof statuses)[number];

class AdminApplicationNeighborhoodDto {
  @ApiProperty({ enum: [1, 2] })
  slot: number;

  @ApiProperty()
  regionName: string;
}

class AdminApplicationImageDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  sortOrder: number;

  @ApiProperty({ format: 'uri', description: '비공개 증빙 사진 서명 URL (5분 유효)' })
  url: string;
}

class AdminPreviousApplicationDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ enum: statuses })
  status: ApplicationStatus;

  @ApiProperty({ format: 'date-time', description: '신청 일시 (KST)' })
  createdAt: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: '처리 일시 (KST)',
  })
  reviewedAt: string | null;
}

export class GetAdminGuardianApplicationResponseDto extends AdminGuardianApplicantDto {
  @ApiProperty({ enum: statuses, description: '심사 중 · 승인 · 반려' })
  status: ApplicationStatus;

  @ApiProperty()
  intro: string;

  @ApiProperty({ type: String, nullable: true, description: '신청자 로그인 수단' })
  provider: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: '처리 일시 (KST)',
  })
  reviewedAt: string | null;

  @ApiProperty({ type: [AdminApplicationNeighborhoodDto], description: '희망 동네 (slot 순)' })
  neighborhoods: AdminApplicationNeighborhoodDto[];

  @ApiProperty({ type: [AdminApplicationImageDto], description: '증빙 사진 (등록 순)' })
  images: AdminApplicationImageDto[];

  @ApiProperty({
    type: [AdminPreviousApplicationDto],
    description: '현재 신청보다 앞선 이력 (최신순)',
  })
  previousApplications: AdminPreviousApplicationDto[];
}
