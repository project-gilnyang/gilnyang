// 담당 E · A7 운영자 초대 코드
import { Injectable } from '@nestjs/common';
import type { Tx } from '../../common/transaction/transaction.types.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { GetAdminInviteCodesQueryDto } from './dto/get-invite-codes.dto.js';

const PAGE_SIZE = 20;

// A3와 동일하게 ILIKE의 특수 문자는 문자 그대로 찾는다.
export function searchPattern(q: string) {
  return '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
}

@Injectable()
export class AdminInviteCodesRepository {
  constructor(private readonly prisma: PrismaService) {}
  list({ page = 1, status, q }: GetAdminInviteCodesQueryDto) {
    return this.prisma.db.transaction(
      async (tx) => {
        let codes = tx.orm.public.InviteCode.where({ issuerType: 'ADMIN' });
        if (status) codes = codes.where({ status });
        if (q) {
          const pattern = searchPattern(q);
          codes = codes.where((c, { fns: f }) =>
            f.or(
              c.code.ilike(pattern),
              c.memo.ilike(pattern),
              c.usedByUser.some((u) => f.and(u.status.neq('WITHDRAWN'), u.nickname.ilike(pattern))),
            ),
          );
        }
        const { totalCount } = await codes.aggregate((a) => ({ totalCount: a.count() }));
        const offset = (page - 1) * PAGE_SIZE;
        if (offset >= totalCount) return { items: [], totalCount };
        const items = await codes
          .select('id', 'code', 'memo', 'status', 'createdAt', 'usedAt', 'usedByUserId')
          .include('usedByUser', (u) => u.select('nickname', 'status'))
          .orderBy([(c) => c.createdAt.desc(), (c) => c.id.desc()])
          .offset(offset)
          .limit(PAGE_SIZE)
          .all();
        return { items, totalCount };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async revoke(tx: Tx, id: number) {
    const plan = tx.raw.sql`
     UPDATE invite_codes SET status = 'REVOKED', revoked_at = NOW()
     WHERE id = ${id} AND status = 'UNUSED' AND issuer_type = 'ADMIN'
     RETURNING id
   `
      .returnsRow({ id: 'pg/int4@1' })
      .build();
    const [updated] = await tx.query(plan);
    if (updated) return 'REVOKED' as const;
    // 경합에서 먼저 커밋된 사용·폐기 결과를 새 스냅샷으로 확인한다.
    const row = await tx.orm.public.InviteCode.where({ id, issuerType: 'ADMIN' })
      .select('status')
      .first();
    return row?.status;
  }
}
