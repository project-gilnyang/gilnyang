// 👤 담당: E — 어드민 공지 A4. 조회·수정·삭제는 게시 중인 공지만 대상으로 해요.
import { Injectable } from '@nestjs/common';
import type { Tx } from '../../common/transaction/transaction.types.js';
import { PrismaService } from '../../database/prisma.service.js';

const PAGE_SIZE = 20;

@Injectable()
export class AdminNoticesRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(page: number) {
    // 건수와 목록 사이에 등록·삭제가 끼어도 같은 시점의 결과를 돌려줘요.
    return this.prisma.db.transaction(
      async (tx) => {
        const active = tx.orm.public.Notice.where((n) => n.deletedAt.isNull());
        const { totalCount } = await active.aggregate((a) => ({ totalCount: a.count() }));
        const offset = (page - 1) * PAGE_SIZE;
        if (offset >= totalCount) return { items: [], totalCount };

        const items = await active
          .select('id', 'title', 'createdAt')
          .include('createdByAdmin', (admin) => admin.select('email'))
          .orderBy((n) => n.id.desc())
          .offset(offset)
          .limit(PAGE_SIZE)
          .all();
        return { items, totalCount };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  find(id: number) {
    return this.prisma.db.orm.public.Notice.where({ id })
      .where((n) => n.deletedAt.isNull())
      .select('id', 'title', 'content', 'createdAt')
      .include('createdByAdmin', (admin) => admin.select('email'))
      .first();
  }

  create(tx: Tx, createdByAdminId: number, title: string, content: string) {
    return tx.orm.public.Notice.select('id').create({ title, content, createdByAdminId });
  }

  update(id: number, title: string, content: string) {
    return this.prisma.db.orm.public.Notice.where({ id })
      .where((n) => n.deletedAt.isNull())
      .updateAndCount({ title, content });
  }

  softDelete(id: number) {
    return this.prisma.db.orm.public.Notice.where({ id })
      .where((n) => n.deletedAt.isNull())
      .updateAndCount((_n, { fns }) => ({
        deletedAt: fns.raw`NOW()`.returns('pg/timestamptz-date@1'),
      }));
  }
}
