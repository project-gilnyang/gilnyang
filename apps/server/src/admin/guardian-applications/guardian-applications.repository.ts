// 담당 E · 심사 데이터는 여기서 조회만 한다. 변경은 D의 계약 함수를 거친다.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

import type {
  GetAdminGuardianApplicationsQueryDto,
  AdminGuardianApplicationItemDto,
} from './dto/get-guardian-applications.dto.js';

export function nicknamePattern(q: string) {
  return '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
}

const PAGE_SIZE = 20;

@Injectable()
export class AdminGuardianApplicationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  list({ page = 1, status = 'PENDING', q }: GetAdminGuardianApplicationsQueryDto) {
    return this.prisma.db.transaction(
      async (tx) => {
        const visible = tx.orm.public.GuardianApplication.where((a) =>
          a.user.some((u) => u.status.neq('WITHDRAWN')),
        );
        const pending = visible.where({ status: 'PENDING' });
        const { pendingCount } = await pending.aggregate((a) => ({ pendingCount: a.count() }));
        const pattern = q ? nicknamePattern(q) : '';
        let filtered = status === 'ALL' ? visible : visible.where({ status });
        if (pattern)
          filtered = filtered.where((a) => a.user.some((u) => u.nickname.ilike(pattern)));
        const totalCount =
          status === 'PENDING' && !pattern
            ? pendingCount
            : (await filtered.aggregate((a) => ({ count: a.count() }))).count;
        const offset = (page - 1) * PAGE_SIZE;
        if (offset >= totalCount) return { items: [], totalCount, pendingCount };

        // 20건을 먼저 고른 뒤 사진과 이전 신청을 따로 집계해 동네 수만큼 중복되지 않게 한다.
        const plan = this.prisma.db.raw.sql`
        WITH page_items AS (
          SELECT a.id, a.user_id, a.created_at, a.reviewed_at, a.status, u.nickname, u.role,
                 CASE WHEN ${status} = 'PENDING' THEN a.created_at END AS received,
                 CASE WHEN ${status} = 'ALL' THEN a.created_at ELSE a.reviewed_at END AS recent
          FROM guardian_applications a JOIN users u ON u.id = a.user_id
          WHERE u.status <> 'WITHDRAWN'
            AND (${status} = 'ALL' OR a.status = ${status})
            AND (${pattern} = '' OR u.nickname ILIKE ${pattern})
          ORDER BY received ASC, CASE WHEN ${status} = 'PENDING' THEN a.id END ASC,
                   recent DESC NULLS LAST, a.id DESC
          LIMIT ${PAGE_SIZE} OFFSET ${offset}
        ), photos AS (
          SELECT application_id, COUNT(*)::int AS image_count
          FROM guardian_application_images img JOIN page_items p ON p.id = img.application_id
          GROUP BY application_id
        ), history AS (
          SELECT p.id, COUNT(*)::int AS previous_count
          FROM page_items p JOIN guardian_applications h ON h.user_id = p.user_id
             AND (h.created_at, h.id) < (p.created_at, p.id)
          GROUP BY p.id
        )
        SELECT p.id, p.user_id, p.created_at, p.reviewed_at, p.status::text AS status,
               p.nickname::text AS nickname, p.role = 'GUARDIAN_BUTLER' AS is_already_guardian,
               COALESCE(h.previous_count,0) AS previous_application_count,
               COALESCE(i.image_count,0) AS image_count,
               n1.region_name::text AS first_region, n2.region_name::text AS second_region
        FROM page_items p
        LEFT JOIN photos i ON i.application_id = p.id
        LEFT JOIN history h ON h.id = p.id
        LEFT JOIN guardian_application_neighborhoods n1 ON n1.application_id = p.id AND n1.slot = 1
        LEFT JOIN guardian_application_neighborhoods n2 ON n2.application_id = p.id AND n2.slot = 2
        ORDER BY p.received ASC, CASE WHEN ${status} = 'PENDING' THEN p.id END ASC,
                 p.recent DESC NULLS LAST, p.id DESC
      `
          .returnsRow({
            id: 'pg/int4@1',
            user_id: 'pg/int4@1',
            created_at: 'pg/timestamptz-date@1',
            reviewed_at: { codecId: 'pg/timestamptz-date@1', nullable: true },
            status: 'pg/text@1',
            first_region: { codecId: 'pg/text@1', nullable: true },
            second_region: { codecId: 'pg/text@1', nullable: true },
            image_count: 'pg/int4@1',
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
          status: row.status as AdminGuardianApplicationItemDto['status'],
          reviewedAt: row.reviewed_at,
          neighborhoods: [row.first_region, row.second_region].filter((name) => name !== null),
          imageCount: row.image_count,
          createdAt: row.created_at,
          isAlreadyGuardian: row.is_already_guardian,
          previousApplicationCount: row.previous_application_count,
        }));
        return { items, totalCount, pendingCount };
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
          .include('user', (user) => user.select('nickname', 'role', 'status', 'provider'))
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
          provider: row.user.provider,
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
