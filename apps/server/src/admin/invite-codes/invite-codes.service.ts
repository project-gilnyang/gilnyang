// 담당 E · A7 운영자 초대 코드
import { ERROR_CODE, ERROR_DEFINITIONS, toKst } from '@gilnyang/shared';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { InviteCodeService } from '../../invite-codes/invite-codes.service.js';
import type {
  GetAdminInviteCodesQueryDto,
  GetAdminInviteCodesResponseDto,
} from './dto/get-invite-codes.dto.js';
import type {
  PostAdminInviteCodesBatchDto,
  PostAdminInviteCodesBatchResponseDto,
} from './dto/post-invite-codes-batch.dto.js';
import { AdminInviteCodesRepository } from './invite-codes.repository.js';

@Injectable()
export class AdminInviteCodesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: AdminInviteCodesRepository,
    private readonly codes: InviteCodeService,
  ) {}

  async list(query: GetAdminInviteCodesQueryDto): Promise<GetAdminInviteCodesResponseDto> {
    const { items, totalCount } = await this.repository.list(query);
    return {
      totalCount,
      items: items.map((row) => ({
        id: row.id,
        code: row.code,
        memo: row.memo,
        status: row.status,
        createdAt: toKst(row.createdAt).format(),
        usedBy:
          row.usedByUserId === null
            ? null
            : {
                userId: row.usedByUserId,
                nickname:
                  row.usedByUser?.status === 'WITHDRAWN'
                    ? null
                    : (row.usedByUser?.nickname ?? null),
              },
        usedAt: row.usedAt ? toKst(row.usedAt).format() : null,
      })),
    };
  }

  batch(
    adminId: number,
    { count, memo }: PostAdminInviteCodesBatchDto,
  ): Promise<PostAdminInviteCodesBatchResponseDto> {
    return this.prisma.db.transaction(async (tx) => {
      const issuer = { issuerType: 'ADMIN' as const, adminId, memo: memo?.trim() ? memo : null };
      for (let i = 0; i < count; i++) await this.codes.generate(tx, issuer);
      return { count };
    });
  }

  revoke(id: number): Promise<void> {
    return this.prisma.db.transaction(
      async (tx) => {
        const status = await this.repository.revoke(tx, id);
        if (status === 'USED') {
          const code = ERROR_CODE.INVITE_CODE_ALREADY_USED;
          throw new ConflictException({ code, message: ERROR_DEFINITIONS[code].message });
        }
        if (status !== 'REVOKED') throw new NotFoundException();
      },
      { isolationLevel: 'ReadCommitted' },
    );
  }
}
