// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NotificationsRepository 단위 테스트
// 📍 이 파일: apps/server/src/notifications/notifications.repository.test.ts
// 🔨 상태: 단위 테스트(2026-12-18) — Prisma는 가짜 객체. 실제 DB INSERT는 확인하지 않았어요.
// ══════════════════════════════════════════════════════════════
//
// Notification.create에 어떤 값이 넘어가는지만 봐요(여섯 컬럼, null 그대로, 기본값 컬럼은 안 넘김).

import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import type { NotifyInput } from './notification.types.js';
import { NotificationsRepository } from './notifications.repository.js';

function setup() {
  const create = vi.fn().mockResolvedValue({ id: 1 });
  const prisma = {
    db: { orm: { public: { Notification: { create } } } },
  } as unknown as PrismaService;
  return { repository: new NotificationsRepository(prisma), create };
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
