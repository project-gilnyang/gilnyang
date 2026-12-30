// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NotificationsRepository 단위 테스트
// 📍 이 파일: apps/server/src/notifications/notifications.repository.test.ts
// 🔨 상태: 단위 테스트(2026-12-19) — create · findByUser · markRead · countUnread. Prisma는 가짜 객체.
//          실제 SQL이 맞는지(특히 countUnreadNotices의 reads.none)는 확인하지 않았어요(미검증).
// ══════════════════════════════════════════════════════════════
//
// 가짜 Prisma로는 "SQL이 맞는지"를 못 봐요. 어떤 조건·값이 Prisma에 넘어가는지만 확인해요.
//   - create: 여섯 컬럼, null 그대로, 기본값 컬럼은 안 넘김
//   - findByUser: 내 알림(userId)만, 커서 조건은 있을 때만, limit + 1개
//   - markRead: id와 userId를 둘 다 걸고 isRead만 바꿈 (남의 알림은 못 바꿈)
//   - countUnread: 내 안 읽은 알림만
//   - countUnreadNotices: 가입 시각 이후 공지만(>=), 삭제·이미 읽은 공지 제외, 사용자가 없으면 0

import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import type { NotifyInput } from './notification.types.js';
import { NotificationsRepository } from './notifications.repository.js';

function setup() {
  const create = vi.fn().mockResolvedValue({ id: 1 }); // 트랜잭션(tx) 안의 Notification.create
  const dbCreate = vi.fn().mockResolvedValue({ id: 1 }); // 트랜잭션 밖(일반 db)의 Notification.create — 불리면 안 돼요

  // where(...).where(...).orderBy(...).limit(...).all() 처럼 이어 쓰는 쿼리를 흉내 내요.
  // 각 단계가 자기 자신을 돌려주고, 끝(all · updateAndCount · aggregate)에서 값을 줘요.
  const query = {
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    all: vi.fn().mockResolvedValue([]),
    updateAndCount: vi.fn().mockResolvedValue(1),
    aggregate: vi.fn().mockResolvedValue({ count: 3 }),
  };
  query.where.mockReturnValue(query);
  query.orderBy.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  // Notification.where(...)는 처음 쿼리를 만들어요. 그 뒤 .where(...)는 query.where예요.
  const notificationWhere = vi.fn().mockReturnValue(query);

  // create는 새 짧은 트랜잭션 안에서 "받는 사람 users 행 잠금(forShare) → 상태 확인 → 저장"을 해요.
  // User.where({id}).select('status').forShare().first() 를 흉내 내고, 호출 순서를 order에 기록해요.
  const JOINED_AT = new Date('2026-12-01T00:00:00.000Z'); // 시험 사용자의 가입 시각
  const order: string[] = [];
  const recipient = { status: 'ACTIVE' } as { status: string } | null;
  const userQuery = {
    select: vi.fn(),
    forShare: vi.fn(),
    first: vi.fn(async () => {
      order.push('first');
      return state.recipient;
    }),
  };
  userQuery.select.mockReturnValue(userQuery);
  userQuery.forShare.mockImplementation(() => {
    order.push('forShare');
    return userQuery;
  });
  const state = { recipient, joined: { createdAt: JOINED_AT } as { createdAt: Date } | null };
  const userWhere = vi.fn().mockReturnValue(userQuery);
  create.mockImplementation(async () => {
    order.push('create');
    return { id: 1 };
  });
  const tx = { orm: { public: { User: { where: userWhere }, Notification: { create } } } };
  const transaction = vi.fn(async (callback: (t: typeof tx) => Promise<unknown>) => callback(tx));

  // 안 읽은 공지 수: User.where({id}).select('createdAt').first() → Notice.where(...).where(...).where(...).aggregate()
  const dbUserQuery = {
    select: vi.fn(),
    first: vi.fn(async () => state.joined),
  };
  dbUserQuery.select.mockReturnValue(dbUserQuery);
  const dbUserWhere = vi.fn().mockReturnValue(dbUserQuery);
  const noticeQuery = {
    where: vi.fn(),
    aggregate: vi.fn().mockResolvedValue({ count: 2 }),
  };
  noticeQuery.where.mockReturnValue(noticeQuery);
  const noticeWhere = vi.fn().mockReturnValue(noticeQuery);

  const prisma = {
    db: {
      transaction,
      orm: {
        public: {
          Notification: { create: dbCreate, where: notificationWhere },
          User: { where: dbUserWhere },
          Notice: { where: noticeWhere },
        },
      },
    },
  } as unknown as PrismaService;
  return {
    repository: new NotificationsRepository(prisma),
    create,
    dbCreate,
    notificationWhere,
    query,
    transaction,
    userWhere,
    userQuery,
    order,
    state,
    dbUserWhere,
    dbUserQuery,
    noticeWhere,
    noticeQuery,
    JOINED_AT,
  };
}

const INPUT: NotifyInput = {
  userId: 7,
  type: 'EMERGENCY_CAT',
  title: '🚨 근처에 도움이 필요한 냥이가 있어요',
  targetName: '치즈',
  targetType: 'CAT',
  targetId: 12,
};

describe('NotificationsRepository.create', () => {
  it('Notification.create에 여섯 컬럼만 정확히 넘겨요', async () => {
    const { repository, create } = setup();

    await repository.create(INPUT);

    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({
      userId: 7,
      type: 'EMERGENCY_CAT',
      title: '🚨 근처에 도움이 필요한 냥이가 있어요',
      targetName: '치즈',
      targetType: 'CAT',
      targetId: 12,
    });
  });

  it('targetType · targetId가 null이면 null 그대로 넘겨요', async () => {
    const { repository, create } = setup();

    await repository.create({
      ...INPUT,
      type: 'PROMOTION_RESULT',
      targetType: 'MY_HOME',
      targetId: null,
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ targetType: 'MY_HOME', targetId: null }),
    );
  });

  it('isRead · createdAt은 넘기지 않아요 (DB 기본값: false · now)', async () => {
    const { repository, create } = setup();

    await repository.create(INPUT);

    const row = create.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(row).not.toHaveProperty('isRead');
    expect(row).not.toHaveProperty('createdAt');
    expect(row).not.toHaveProperty('id');
  });

  it('DB 오류는 그대로 던져요', async () => {
    const { repository, create } = setup();
    const failure = new Error('title too long');
    create.mockRejectedValue(failure);

    await expect(repository.create(INPUT)).rejects.toBe(failure);
  });

  describe('받는 사람 잠금과 탈퇴 확인 (PR #125 동시성 검토, 정책 01 §6.7)', () => {
    it('받는 사람이 활동 중이면 저장하고 true를 돌려줘요', async () => {
      const { repository, create } = setup();

      expect(await repository.create(INPUT)).toBe(true);
      expect(create).toHaveBeenCalledTimes(1);
    });

    it('받는 사람이 정지(SUSPENDED) 상태여도 여기서는 거르지 않고 저장해요 (정지 알림 정책은 호출하는 쪽)', async () => {
      const { repository, create, state } = setup();
      state.recipient = { status: 'SUSPENDED' };

      expect(await repository.create(INPUT)).toBe(true);
      expect(create).toHaveBeenCalledTimes(1);
    });

    it('받는 사람이 탈퇴(WITHDRAWN)했으면 저장하지 않고 false를 돌려줘요', async () => {
      const { repository, create, state } = setup();
      state.recipient = { status: 'WITHDRAWN' };

      expect(await repository.create(INPUT)).toBe(false);
      expect(create).not.toHaveBeenCalled();
    });

    it('받는 사람 users 행이 없으면 건너뛰지 않고 저장을 시도해요 (외래키 오류가 호출하는 쪽 버그를 알려줘요)', async () => {
      const { repository, create, state } = setup();
      state.recipient = null;
      const fkError = Object.assign(new Error('FK 위반'), { sqlState: '23503' });
      create.mockRejectedValueOnce(fkError);

      await expect(repository.create(INPUT)).rejects.toBe(fkError);
      expect(create).toHaveBeenCalledTimes(1);
    });

    it('받는 사람 users 행을 id로 찾고 status만 읽으며 FOR SHARE로 잠가요', async () => {
      const { repository, userWhere, userQuery } = setup();

      await repository.create(INPUT);

      expect(userWhere).toHaveBeenCalledWith({ id: 7 });
      expect(userQuery.select).toHaveBeenCalledWith('status');
      expect(userQuery.forShare).toHaveBeenCalledTimes(1);
    });

    it('잠금 → 상태 읽기 → 저장 순서로 한 트랜잭션 안에서 해요', async () => {
      const { repository, transaction, order } = setup();

      await repository.create(INPUT);

      expect(transaction).toHaveBeenCalledTimes(1);
      expect(order).toEqual(['forShare', 'first', 'create']);
    });

    it('탈퇴자는 잠그고 읽기만 하고 저장 단계로 가지 않아요', async () => {
      const { repository, order, state } = setup();
      state.recipient = { status: 'WITHDRAWN' };

      await repository.create(INPUT);

      expect(order).toEqual(['forShare', 'first']);
    });

    it('저장은 잠근 트랜잭션의 tx로만 해요 (트랜잭션 밖 일반 연결로 저장하면 잠금이 소용없어요)', async () => {
      const { repository, create, dbCreate, transaction } = setup();

      await repository.create(INPUT);

      expect(transaction).toHaveBeenCalledTimes(1);
      expect(create).toHaveBeenCalledTimes(1);
      expect(dbCreate).not.toHaveBeenCalled();
    });

    it('잠금·조회에서 DB 오류가 나면 저장하지 않고 그대로 던져요', async () => {
      const { repository, create, userQuery } = setup();
      const failure = new Error('deadlock detected');
      userQuery.first.mockRejectedValueOnce(failure);

      await expect(repository.create(INPUT)).rejects.toBe(failure);
      expect(create).not.toHaveBeenCalled();
    });
  });
});

describe('NotificationsRepository.findByUser', () => {
  it('내 알림(userId)만 조회하고, 커서가 없으면 커서 조건을 붙이지 않아요', async () => {
    const { repository, notificationWhere, query } = setup();

    await repository.findByUser(7, { limit: 20 });

    expect(notificationWhere).toHaveBeenCalledWith({ userId: 7 });
    expect(query.where).not.toHaveBeenCalled(); // 커서 조건 없음
  });

  it('커서가 있으면 조건을 하나 더 붙여요', async () => {
    const { repository, query } = setup();

    await repository.findByUser(7, { cursor: 22, limit: 20 });

    expect(query.where).toHaveBeenCalledTimes(1);
  });

  it('limit보다 1개 더(limit + 1) 읽어서 서비스가 다음 페이지를 판단하게 해요', async () => {
    const { repository, query } = setup();

    await repository.findByUser(7, { limit: 20 });

    expect(query.limit).toHaveBeenCalledWith(21);
  });

  it('정렬을 지정하고(orderBy), 읽은 행을 그대로 돌려줘요', async () => {
    const { repository, query } = setup();
    const rows = [{ id: 2 }, { id: 1 }];
    query.all.mockResolvedValue(rows);

    await expect(repository.findByUser(7, { limit: 20 })).resolves.toBe(rows);
    expect(query.orderBy).toHaveBeenCalledTimes(1);
  });
});

describe('NotificationsRepository.markRead', () => {
  it('id와 userId를 둘 다 걸어서 남의 알림은 바뀌지 않게 하고, isRead만 true로 바꿔요', async () => {
    const { repository, notificationWhere, query } = setup();

    await repository.markRead(7, 31);

    expect(notificationWhere).toHaveBeenCalledWith({ userId: 7, id: 31 });
    expect(query.updateAndCount).toHaveBeenCalledWith({ isRead: true });
  });

  it('바뀐 행 수를 그대로 돌려줘요 (0이면 서비스가 404로 바꿔요)', async () => {
    const { repository, query } = setup();
    query.updateAndCount.mockResolvedValue(0);

    await expect(repository.markRead(7, 999)).resolves.toBe(0);
  });
});

describe('NotificationsRepository.countUnread', () => {
  it('내 안 읽은 알림만 세어요', async () => {
    const { repository, notificationWhere } = setup();

    await expect(repository.countUnread(7)).resolves.toBe(3);
    expect(notificationWhere).toHaveBeenCalledWith({ userId: 7, isRead: false });
  });
});

describe('NotificationsRepository.countUnreadNotices', () => {
  // where에 넘긴 함수를 가짜 컬럼으로 실행해서, 어떤 조건을 걸었는지 모아요.
  function collectConditions(
    noticeQuery: { where: ReturnType<typeof vi.fn> },
    firstWhere: ReturnType<typeof vi.fn>,
  ) {
    const calls: string[] = [];
    const gteArgs: unknown[] = [];
    const noneArgs: number[] = [];
    const column = {
      deletedAt: { isNull: () => calls.push('deletedAt.isNull') },
      createdAt: {
        gte: (value: unknown) => {
          calls.push('createdAt.gte');
          gteArgs.push(value);
        },
      },
      reads: {
        none: (predicate: (r: { userId: { eq: (v: number) => void } }) => void) => {
          calls.push('reads.none');
          predicate({ userId: { eq: (v: number) => noneArgs.push(v) } });
        },
      },
    };
    const callbacks = [
      ...firstWhere.mock.calls.map((c) => c[0] as unknown),
      ...noticeQuery.where.mock.calls.map((c) => c[0] as unknown),
    ];
    for (const callback of callbacks) (callback as (n: typeof column) => void)(column);
    return { calls, gteArgs, noneArgs };
  }

  it('가입 시각 이후 공지만 세요: 내 가입 시각을 읽어 createdAt >= 가입 시각 조건을 걸어요', async () => {
    const { repository, dbUserWhere, dbUserQuery, noticeWhere, noticeQuery, JOINED_AT } = setup();

    await expect(repository.countUnreadNotices(7)).resolves.toBe(2);

    expect(dbUserWhere).toHaveBeenCalledWith({ id: 7 });
    expect(dbUserQuery.select).toHaveBeenCalledWith('createdAt');
    const { gteArgs } = collectConditions(noticeQuery, noticeWhere);
    expect(gteArgs).toEqual([JOINED_AT]);
  });

  it('삭제된 공지와 내가 이미 읽은 공지는 그대로 제외해요', async () => {
    const { repository, noticeWhere, noticeQuery } = setup();

    await repository.countUnreadNotices(7);

    const { calls, noneArgs } = collectConditions(noticeQuery, noticeWhere);
    expect(calls).toEqual(['deletedAt.isNull', 'createdAt.gte', 'reads.none']);
    expect(noneArgs).toEqual([7]);
  });

  it('사용자를 못 찾으면 공지를 세지 않고 0을 돌려줘요', async () => {
    const { repository, state, noticeWhere } = setup();
    state.joined = null;

    await expect(repository.countUnreadNotices(7)).resolves.toBe(0);
    expect(noticeWhere).not.toHaveBeenCalled();
  });
});
