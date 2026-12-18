// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NotificationService 단위 테스트
// 📍 이 파일: apps/server/src/notifications/notifications.service.test.ts
// 🔨 상태: 단위 테스트(2026-12-18) — 리포지토리는 가짜(vi.fn). 실제 DB INSERT는 확인하지 않았어요.
// ══════════════════════════════════════════════════════════════

import { describe, expect, it, vi } from 'vitest';

import {
  NOTIFICATION_TARGET_TYPE,
  NOTIFICATION_TYPE,
  type NotifyInput,
} from './notification.types.js';
import type { NotificationsRepository } from './notifications.repository.js';
import { NotificationService } from './notifications.service.js';

const INPUT: NotifyInput = {
  userId: 7,
  type: 'SOS_CLOSED',
  title: '🍚 급식 SOS가 마감됐어요',
  targetName: '골목 밥자리',
  targetType: 'SOS',
  targetId: 31,
};

function setup(create = vi.fn().mockResolvedValue(undefined)) {
  const repository = { create } as unknown as NotificationsRepository;
  return { service: new NotificationService(repository), create };
}

describe('NotificationService.notify', () => {
  it('받은 입력을 그대로 알림함 저장에 넘겨요', async () => {
    const { service, create } = setup();

    await service.notify(INPUT);

    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(INPUT);
  });

  it('이동 대상이 없는 알림(MY_HOME 등)은 targetId를 null로 넘겨요', async () => {
    const { service, create } = setup();
    const input: NotifyInput = {
      ...INPUT,
      type: 'PROMOTION_RESULT',
      targetType: 'MY_HOME',
      targetId: null,
    };

    await service.notify(input);

    expect(create).toHaveBeenCalledWith(input);
  });

  it('저장이 실패하면 오류를 그대로 던져요 (afterCommit이 로그만 남기도록)', async () => {
    const failure = new Error('FK 위반');
    const { service } = setup(vi.fn().mockRejectedValue(failure));

    await expect(service.notify(INPUT)).rejects.toBe(failure);
  });
});

describe('알림 타입 상수 (01 §6.5)', () => {
  it('활동 알림은 정책 표의 12종이에요 (SOS_CREATED는 팀 확인 전이라 없어요)', () => {
    expect(Object.keys(NOTIFICATION_TYPE).sort()).toEqual(
      [
        'CONTENT_HIDDEN',
        'CONTENT_UNHIDDEN',
        'EMERGENCY_CAT',
        'INVITE_USED',
        'PROMOTION_RESULT',
        'SOS_ACCEPTED',
        'SOS_CLOSED',
        'SOS_COMPLETED',
        'SOS_CORRECTED',
        'SOS_EXPIRED',
        'SOS_REOPENED',
        'SOS_TIME_PASSED',
      ].sort(),
    );
    expect(Object.keys(NOTIFICATION_TYPE)).toHaveLength(12);
  });

  it('키와 값이 같아요 (DB에는 값이 저장돼요)', () => {
    for (const [key, value] of Object.entries(NOTIFICATION_TYPE)) {
      expect(value).toBe(key);
    }
  });

  it('이동 대상 종류는 ERD의 5종이에요', () => {
    expect(Object.values(NOTIFICATION_TARGET_TYPE).sort()).toEqual(
      ['CAT', 'INVITE_CODES', 'MY_HOME', 'SOS', 'SPOT'].sort(),
    );
  });
});
