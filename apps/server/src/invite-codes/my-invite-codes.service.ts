// 담당 E · MY14·MY15 수호집사 초대 코드 (정책 05 §6.8)
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ERROR_CODE, ERROR_DEFINITIONS, toKst } from '@gilnyang/shared';
import { PrismaService } from '../database/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import type { GetMeInviteCodesResponseDto } from './dto/get-me-invite-codes.dto.js';
import type { PostMeInviteCodesResponseDto } from './dto/post-me-invite-codes.dto.js';
import { InviteCodesRepository } from './invite-codes.repository.js';
import { InviteCodeService } from './invite-codes.service.js';

// Prisma의 제약 이름에는 계약 생성 시 해시가 붙는다. 다른 CHECK 위반은 그대로 전달한다.
function isIssueLimit(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const { sqlState, code, constraint } = error as {
    sqlState?: unknown;
    code?: unknown;
    constraint?: unknown;
  };
  return (
    (sqlState ?? code) === '23514' &&
    typeof constraint === 'string' &&
    /^users_invite_code_issued_count_range(?:_[0-9a-f]{8})?$/.test(constraint)
  );
}

@Injectable()
export class MyInviteCodesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly codes: InviteCodeService,
    private readonly repository: InviteCodesRepository,
  ) {}

  list(userId: number): Promise<GetMeInviteCodesResponseDto> {
    return this.prisma.db.transaction(
      async (tx) => {
        const user = await this.repository.issuedCount(tx, userId);
        if (!user) throw new NotFoundException();
        const rows = await this.repository.listMine(tx, userId);
        return {
          issuedCount: user.inviteCodeIssuedCount,
          items: rows.map(({ code, status, createdAt }) => {
            // USER 코드의 폐기는 DB 제약으로도 금지된다.
            if (status === 'REVOKED') throw new InternalServerErrorException();
            return { code, status, createdAt: toKst(createdAt).format() };
          }),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async issue(userId: number): Promise<PostMeInviteCodesResponseDto> {
    try {
      return await this.prisma.db.transaction(async (tx) => {
        const issuedCount = await this.users.incrementInviteIssued(tx, userId);
        const { id, code } = await this.codes.generate(tx, { issuerType: 'USER', userId });
        const row = await this.repository.issuedAt(tx, id);
        if (!row) throw new InternalServerErrorException();
        return {
          code,
          status: 'UNUSED' as const,
          issuedCount,
          createdAt: toKst(row.createdAt).format(),
        };
      });
    } catch (error) {
      // 트랜잭션 롤백이 끝난 뒤에만 한도 오류를 변환한다.
      if (!isIssueLimit(error)) throw error;
      const code = ERROR_CODE.INVITE_LIMIT_REACHED;
      throw new BadRequestException({ code, message: ERROR_DEFINITIONS[code].message });
    }
  }
}
