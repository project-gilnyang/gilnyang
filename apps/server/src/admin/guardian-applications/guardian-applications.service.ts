// 담당 E · 정책 05 §7.1. 승인·반려의 경합 판단과 커밋 후 알림은 D가 담당한다.
import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { toKst } from '@gilnyang/shared';
import { PrismaService } from '../../database/prisma.service.js';
import { GuardianApplicationService } from '../../guardian/guardian.service.js';
import { ImageUrlService } from '../../uploads/image-url.service.js';
import type {
  GetAdminGuardianApplicationsQueryDto,
  GetAdminGuardianApplicationsResponseDto,
} from './dto/get-guardian-applications.dto.js';
import type { GetAdminGuardianApplicationResponseDto } from './dto/get-guardian-applications-id.dto.js';
import { AdminGuardianApplicationsRepository } from './guardian-applications.repository.js';

function reviewDates(row: { createdAt: Date; reviewedAt: Date | null }) {
  return {
    createdAt: toKst(row.createdAt).format(),
    reviewedAt: row.reviewedAt ? toKst(row.reviewedAt).format() : null,
  };
}

@Injectable()
export class AdminGuardianApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: AdminGuardianApplicationsRepository,
    private readonly guardian: GuardianApplicationService,
    private readonly imageUrls: ImageUrlService,
  ) {}

  async list(
    query: GetAdminGuardianApplicationsQueryDto = {},
  ): Promise<GetAdminGuardianApplicationsResponseDto> {
    const { items, totalCount, pendingCount } = await this.repository.list({
      page: 1,
      status: 'PENDING',
      ...query,
    });
    return {
      items: items.map((item) => ({ ...item, ...reviewDates(item) })),
      totalCount,
      pendingCount,
    };
  }

  async detail(id: number): Promise<GetAdminGuardianApplicationResponseDto> {
    const row = await this.repository.find(id);
    if (!row) throw new NotFoundException();
    const { images, previousApplications, ...application } = row;
    // 조회 트랜잭션이 끝난 뒤 본인 증빙만 서명한다. 실패 시 키나 부분 결과를 내보내지 않는다.
    const signed = await Promise.all(
      images.map(async ({ sortOrder, imageUrl }) => {
        if (!imageUrl.startsWith(`private/evidence/${row.userId}/`))
          throw new InternalServerErrorException();
        try {
          return { sortOrder, url: await this.imageUrls.sign(imageUrl) };
        } catch {
          throw new InternalServerErrorException();
        }
      }),
    );
    return {
      ...application,
      ...reviewDates(row),
      images: signed,
      previousApplications: previousApplications.map((entry) => ({
        ...entry,
        ...reviewDates(entry),
      })),
    };
  }

  approve(id: number, adminId: number): Promise<void> {
    return this.prisma.db.transaction((tx) => this.guardian.approve(tx, id, adminId));
  }

  reject(id: number, adminId: number): Promise<void> {
    return this.prisma.db.transaction((tx) => this.guardian.reject(tx, id, adminId));
  }
}
