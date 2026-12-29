// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 콘텐츠 관리(A6) 조회
// 📍 이 파일: apps/server/src/admin/contents/contents.repository.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — contents.service.ts
// 📚 근거 — 00 §6.5(다른 담당 테이블은 읽기만), 03 §7, ERD cats · feeding_spots
// ══════════════════════════════════════════════════════════════
// 여기서는 읽기와 행 잠금만 해요. 숨김 칸을 바꾸는 것은 B CatsService · C SpotService의 setHidden이에요.
import { Injectable } from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';

import type { Tx } from '../../common/transaction/transaction.types.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { ContentType } from './content-params.js';
import type { ContentStatus } from './dto/get-contents-type.dto.js';

/** 한 페이지 건수(어드민 공통 규칙). */
export const ADMIN_CONTENTS_PAGE_SIZE = 20;

export interface ListContentsFilter {
  status?: ContentStatus;
  q?: string;
  userId?: number;
  page: number;
}

/** 숨김 처리 전에 잠근 대상 */
export interface LockedContent {
  authorId: number;
  name: string;
  isHiddenByAdmin: boolean;
  deletedAt: Date | null;
}

/** LIKE에서 특별한 뜻이 있는 글자(`%` `_` `\`)를 그냥 글자로 만들어요. */
function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, '\\$&')}%`;
}

@Injectable()
export class AdminContentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 냥이 카드 한 페이지와 전체 건수. 삭제한 카드는 목록에 없어요. */
  listCats(filter: ListContentsFilter) {
    return this.prisma.db.transaction(
      async (tx) => {
        let cats = tx.orm.public.Cat.where((c) => c.deletedAt.isNull());

        if (filter.userId) cats = cats.where({ authorId: filter.userId });
        if (filter.status === 'SUSPENDED_HIDDEN') {
          cats = cats.where((c) => c.author.some((u) => u.status.eq('SUSPENDED')));
        } else if (filter.status) {
          cats = cats
            .where({ isHiddenByAdmin: filter.status === 'HIDDEN' })
            .where((c) => c.author.none((u) => u.status.eq('SUSPENDED')));
        }
        if (filter.q) {
          const pattern = likePattern(filter.q);
          cats = cats.where((c) =>
            or(
              c.name.ilike(pattern),
              c.regionName.ilike(pattern),
              c.author.some((u) => u.nickname.ilike(pattern)),
            ),
          );
        }

        const { totalCount } = await cats.aggregate((a) => ({ totalCount: a.count() }));
        const offset = (filter.page - 1) * ADMIN_CONTENTS_PAGE_SIZE;
        if (offset >= totalCount) return { items: [], totalCount };

        const items = await cats
          .select(
            'id',
            'authorId',
            'name',
            'regionName',
            'cutoutImageUrl',
            'careCount',
            'isHiddenByAdmin',
            'createdAt',
            'deletedAt',
          )
          .include('author', (u) => u.select('nickname', 'status'))
          .orderBy([(c) => c.createdAt.desc(), (c) => c.id.desc()])
          .offset(offset)
          .limit(ADMIN_CONTENTS_PAGE_SIZE)
          .all();
        return { items, totalCount };
      },
      // 건수와 목록을 같은 시점의 데이터로 읽어요.
      { isolationLevel: 'RepeatableRead' },
    );
  }

  /** 밥자리 한 페이지와 전체 건수. `전체`에는 삭제한 밥자리도 들어가요. */
  listSpots(filter: ListContentsFilter) {
    return this.prisma.db.transaction(
      async (tx) => {
        let spots = tx.orm.public.FeedingSpot.where((s) => s.id.gt(0));

        if (filter.userId) spots = spots.where({ authorId: filter.userId });
        if (filter.status === 'DELETED') {
          spots = spots.where((s) => s.deletedAt.isNotNull());
        } else if (filter.status === 'SUSPENDED_HIDDEN') {
          spots = spots
            .where((s) => s.deletedAt.isNull())
            .where((s) => s.author.some((u) => u.status.eq('SUSPENDED')));
        } else if (filter.status) {
          spots = spots
            .where((s) => s.deletedAt.isNull())
            .where({ isHiddenByAdmin: filter.status === 'HIDDEN' })
            .where((s) => s.author.none((u) => u.status.eq('SUSPENDED')));
        }
        if (filter.q) {
          const pattern = likePattern(filter.q);
          spots = spots.where((s) =>
            or(
              s.alias.ilike(pattern),
              s.regionName.ilike(pattern),
              s.author.some((u) => u.nickname.ilike(pattern)),
            ),
          );
        }

        const { totalCount } = await spots.aggregate((a) => ({ totalCount: a.count() }));
        const offset = (filter.page - 1) * ADMIN_CONTENTS_PAGE_SIZE;
        if (offset >= totalCount) return { items: [], totalCount };

        const items = await spots
          .select(
            'id',
            'authorId',
            'alias',
            'regionName',
            'isHiddenByAdmin',
            'createdAt',
            'deletedAt',
          )
          .include('author', (u) => u.select('nickname', 'status'))
          .include('images', (i) =>
            i
              .where((image) => image.deletedAt.isNull())
              .orderBy((image) => image.sortOrder.asc())
              .select('imageUrl'),
          )
          .include('sosRequests', (r) =>
            r.where((sos) => sos.status.in(['OPEN', 'ACCEPTED'])).select('status'),
          )
          .orderBy([(s) => s.createdAt.desc(), (s) => s.id.desc()])
          .offset(offset)
          .limit(ADMIN_CONTENTS_PAGE_SIZE)
          .all();
        return { items, totalCount };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  findCat(catId: number) {
    return this.prisma.db.orm.public.Cat.where({ id: catId })
      .include('author', (u) => u.select('nickname', 'role', 'status', 'suspendedAt'))
      .include('hiddenByAdmin', (a) => a.select('email'))
      .first();
  }

  findSpot(spotId: number) {
    return this.prisma.db.orm.public.FeedingSpot.where({ id: spotId })
      .include('author', (u) => u.select('nickname', 'role', 'status', 'suspendedAt'))
      .include('hiddenByAdmin', (a) => a.select('email'))
      .include('images', (i) =>
        i
          .where((image) => image.deletedAt.isNull())
          .orderBy((image) => image.sortOrder.asc())
          .select('imageUrl'),
      )
      .include('sosRequests', (r) =>
        r.where((sos) => sos.status.in(['OPEN', 'ACCEPTED'])).select('status', 'targetDate'),
      )
      .first();
  }

  /** 상태를 확인하고 바꾸는 사이에 삭제·다른 운영자의 처리가 끼지 않게 행을 잠가요. */
  async lockContent(tx: Tx, type: ContentType, id: number): Promise<LockedContent | null> {
    if (type === 'cats') {
      const cat = await tx.orm.public.Cat.where({ id })
        .select('authorId', 'name', 'isHiddenByAdmin', 'deletedAt')
        .forNoKeyUpdate()
        .first();
      return cat ?? null;
    }
    const spot = await tx.orm.public.FeedingSpot.where({ id })
      .select('authorId', 'alias', 'isHiddenByAdmin', 'deletedAt')
      .forNoKeyUpdate()
      .first();
    if (!spot) return null;
    const { alias, ...rest } = spot;
    return { ...rest, name: alias };
  }

  async isAuthorSuspended(tx: Tx, authorId: number): Promise<boolean> {
    const user = await tx.orm.public.User.where({ id: authorId }).select('status').first();
    return user?.status === 'SUSPENDED';
  }
}
