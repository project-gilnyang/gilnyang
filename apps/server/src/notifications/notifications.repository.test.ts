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

import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import type { NotifyInput } from './notification.types.js';
import { NotificationsRepository } from './notifications.repository.js';

function setup() {
  const create = vi.fn().mockResolvedValue({ id: 1 });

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

  const prisma = {
    db: { orm: { public: { Notification: { create, where: notificationWhere } } } },
  } as unknown as PrismaService;
  return { repository: new NotificationsRepository(prisma), create, notificationWhere, query };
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
