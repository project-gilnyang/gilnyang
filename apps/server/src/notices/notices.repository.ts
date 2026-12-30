// 👤 담당: E — 공지 조회 및 읽음 (05 §6.5, 00 §6.5, 01 §6.7)
import { ERROR_CODE } from '@gilnyang/shared';
import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class NoticesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: number, cursor: number | undefined, limit: number) {
    // A의 countUnreadNotices와 같은 사용자별 조건을 한 SELECT에서 판정한다.
    const lastId = cursor === undefined ? 2147483647 : cursor - 1;
    const plan = this.prisma.db.raw.sql`
      SELECT n.id, n.title, n.created_at AS "createdAt",
             (n.created_at < u.created_at OR EXISTS (
               SELECT 1 FROM notice_reads r
               WHERE r.user_id = u.id AND r.notice_id = n.id
             )) AS "isRead"
      FROM notices n
      JOIN users u ON u.id = ${userId}
      WHERE n.deleted_at IS NULL AND n.id <= ${lastId}
      ORDER BY n.id DESC
      LIMIT ${limit + 1}
    `
      .returnsRow({
        id: 'pg/int4@1',
        title: 'pg/text@1',
        createdAt: 'pg/timestamptz-date@1',
        isRead: 'pg/bool@1',
      })
      .build();
    return this.prisma.db.query(plan).toArray();
  }

  findAndMarkRead(userId: number, noticeId: number) {
    return this.prisma.db.transaction(async (tx) => {
      // 가드 통과 후 탈퇴가 겹쳐도 읽음 삭제 뒤에 다시 쓰지 않도록 users부터 잠가요.
      const user = await tx.orm.public.User.where({ id: userId })
        .select('status')
        .forShare()
        .first();
      if (!user || user.status === 'WITHDRAWN') throw new UnauthorizedException();
      if (user.status === 'SUSPENDED')
        throw new ForbiddenException({ code: ERROR_CODE.USER_SUSPENDED });

      // 삭제와 읽기를 직렬화하되, 여러 사용자의 동시 읽기는 허용해요.
      const notice = await tx.orm.public.Notice.where({ id: noticeId })
        .where((n) => n.deletedAt.isNull())
        .select('id', 'title', 'content', 'createdAt')
        .forShare()
        .first();
      if (!notice) return null;

      await tx.orm.public.NoticeRead.createAndCount([{ userId, noticeId }], {
        onConflict: 'skip',
        conflictOn: ['userId', 'noticeId'],
      });
      return notice;
    });
  }

  /** 그 사용자의 공지 읽음 기록을 모두 물리 삭제하고 지운 행 수를 돌려줘요. */
  removeReadsByUser(tx: Tx, userId: number) {
    return tx.orm.public.NoticeRead.where({ userId }).deleteAndCount();
  }
}
