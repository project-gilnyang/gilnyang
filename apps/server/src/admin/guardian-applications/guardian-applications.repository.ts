// 담당 E · 심사 데이터는 여기서 조회만 한다. 변경은 D의 계약 함수를 거친다.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

const PAGE_SIZE = 20;

@Injectable()
export class AdminGuardianApplicationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(page: number) {
    return this.prisma.db.transaction(
      async (tx) => {
        const pending = tx.orm.public.GuardianApplication.where({ status: 'PENDING' }).where((a) =>
          a.user.none((u) => u.status.eq('WITHDRAWN')),
        );
        const { totalCount } = await pending.aggregate((a) => ({ totalCount: a.count() }));
        const offset = (page - 1) * PAGE_SIZE;
        if (offset >= totalCount) return { items: [], totalCount };

        // 접수순으로 한 페이지를 먼저 고른 뒤 같은 사람의 이전 신청만 한 번에 센다.
        const plan = this.prisma.db.raw.sql`
        WITH page_items AS (
          SELECT a.id, a.user_id, a.created_at, u.nickname, u.role
          FROM guardian_applications a JOIN users u ON u.id = a.user_id
          WHERE a.status = 'PENDING' AND u.status <> 'WITHDRAWN'
          ORDER BY a.created_at, a.id
          LIMIT ${PAGE_SIZE} OFFSET ${offset}
        )
        SELECT p.id, p.user_id, p.created_at, p.nickname::text AS nickname,
               p.role = 'GUARDIAN_BUTLER' AS is_already_guardian,
               COUNT(h.id)::int AS previous_application_count
        FROM page_items p
        LEFT JOIN guardian_applications h ON h.user_id = p.user_id
          AND (h.created_at, h.id) < (p.created_at, p.id)
        GROUP BY p.id, p.user_id, p.created_at, p.nickname, p.role
        ORDER BY p.created_at, p.id
      `
          .returnsRow({
            id: 'pg/int4@1',
            user_id: 'pg/int4@1',
            created_at: 'pg/timestamptz-date@1',
            nickname: { codecId: 'pg/text@1', nullable: true },
            is_already_guardian: 'pg/bool@1',
            previous_application_count: 'pg/int4@1',
          })
          .build();
        const rows = await tx.query(plan);
        const items = rows.map((row) => ({
          id: row.id,
          userId: row.user_id,
          nickname: row.nickname,
          createdAt: row.created_at,
          isAlreadyGuardian: row.is_already_guardian,
          previousApplicationCount: row.previous_application_count,
        }));
        return { items, totalCount };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  find(id: number) {
    return this.prisma.db.transaction(
      async (tx) => {
        const db = tx.orm.public;
        const row = await db.GuardianApplication.where({ id })
          .select('id', 'userId', 'createdAt', 'reviewedAt', 'intro', 'status')
          .include('user', (user) => user.select('nickname', 'role', 'status'))
          .first();
        if (!row?.user || row.user.status === 'WITHDRAWN') return null;
        const neighborhoods = await db.GuardianApplicationNeighborhood.where({ applicationId: id })
          .select('slot', 'regionName')
          .orderBy((n) => n.slot.asc())
          .all();
        const images = await db.GuardianApplicationImage.where({ applicationId: id })
          .select('sortOrder', 'imageUrl')
          .orderBy([(i) => i.sortOrder.asc(), (i) => i.id.asc()])
          .all();
        // 처리된 신청을 열 때도 이후 신청은 제외한다. DB의 시각 정밀도를 유지하도록 DB 정렬을 사용한다.
        const history = await db.GuardianApplication.where({ userId: row.userId })
          .select('id', 'status', 'createdAt', 'reviewedAt')
          .orderBy([(a) => a.createdAt.desc(), (a) => a.id.desc()])
          .all();
        const previousApplications = history.slice(history.findIndex((a) => a.id === id) + 1);
        return {
          id: row.id,
          userId: row.userId,
          nickname: row.user.nickname,
          createdAt: row.createdAt,
          reviewedAt: row.reviewedAt,
          status: row.status,
          intro: row.intro,
          isAlreadyGuardian: row.user.role === 'GUARDIAN_BUTLER',
          neighborhoods,
          images,
          previousApplications,
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
