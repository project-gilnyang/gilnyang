// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NotificationService 단위 테스트
// 📍 이 파일: apps/server/src/notifications/notifications.service.test.ts
// 🔨 상태: 단위 테스트(2026-12-19) — notify · list · markRead · getUnreadCount · 웹 푸시 연결·sendNoticePush(2026-12-30). 리포지토리는 가짜(vi.fn). · 타입 13종(SOS_CREATED, 2026-12-23).
//          실제 DB 저장·조회는 확인하지 않았어요(미검증).
// ══════════════════════════════════════════════════════════════

import { Logger, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import {
  NOTIFICATION_TARGET_TYPE,
  NOTIFICATION_TYPE,
  type NotifyInput,
} from './notification.types.js';
import type { NotificationRecord, NotificationsRepository } from './notifications.repository.js';
import { NotificationService } from './notifications.service.js';
import type { WebPushService } from '../web-push/web-push.service.js';

const INPUT: NotifyInput = {
  userId: 7,
  type: 'SOS_CLOSED',
  title: '🍚 급식 SOS가 마감됐어요',
  targetName: '골목 밥자리',
  targetType: 'SOS',
  targetId: 31,
};

/** 리포지토리 함수들을 가짜(vi.fn)로 바꿔 끼운 서비스를 만들어요. 필요한 함수만 값을 정해 주면 돼요. */
function setup(
  overrides: Partial<{
    create: ReturnType<typeof vi.fn>;
    findByUser: ReturnType<typeof vi.fn>;
    markRead: ReturnType<typeof vi.fn>;
    countUnread: ReturnType<typeof vi.fn>;
    countUnreadNotices: ReturnType<typeof vi.fn>;
  }> = {},
) {
  const repo = {
    create: vi.fn().mockResolvedValue(true), // 저장했으면 true, 받는 사람이 탈퇴해서 건너뛰었으면 false
    findByUser: vi.fn().mockResolvedValue([]),
    markRead: vi.fn().mockResolvedValue(1),
    countUnread: vi.fn().mockResolvedValue(0),
    countUnreadNotices: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
  const webPush = {
    sendToUser: vi.fn().mockResolvedValue(undefined),
    sendToAll: vi.fn().mockResolvedValue(undefined),
  };
  const service = new NotificationService(
    repo as unknown as NotificationsRepository,
    webPush as unknown as WebPushService,
  );
  return { service, webPush, ...repo };
}

/** id가 큰 쪽(최신)부터 count개의 알림 행을 만들어요. 예) makeRows(3, 40) → id 40, 39, 38 */
function makeRows(count: number, firstId: number): NotificationRecord[] {
  return Array.from({ length: count }, (_, i) => ({
    id: firstId - i,
    type: 'SOS_CLOSED',
    title: '🍚 급식 SOS가 마감됐어요',
    targetName: '골목 밥자리',
    targetType: 'SOS',
    targetId: 31,
    isRead: false,
    createdAt: new Date('2026-12-18T10:30:00Z'),
  }));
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
    const { service } = setup({ create: vi.fn().mockRejectedValue(failure) });

    await expect(service.notify(INPUT)).rejects.toBe(failure);
  });

  describe('받는 사람이 탈퇴한 경우 (PR #125 동시성 검토, 정책 01 §6.7)', () => {
    it('저장 함수가 false(건너뜀)를 주면 오류 없이 끝나요', async () => {
      vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
      const { service, create } = setup({ create: vi.fn().mockResolvedValue(false) });

      await expect(service.notify(INPUT)).resolves.toBeUndefined();
      expect(create).toHaveBeenCalledTimes(1);
      vi.restoreAllMocks();
    });

    it('건너뛰면 디버그 로그만 남기고 경고·오류 로그는 남기지 않아요', async () => {
      const debug = vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
      const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
      const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const { service } = setup({ create: vi.fn().mockResolvedValue(false) });

      await service.notify(INPUT);

      expect(debug).toHaveBeenCalledTimes(1);
      expect(String(debug.mock.calls[0]?.[0])).toContain('userId=7');
      expect(warn).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    });

    it('저장했으면(true) 건너뜀 로그를 남기지 않아요', async () => {
      const debug = vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
      const { service } = setup();

      await service.notify(INPUT);

      expect(debug).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    });

    it('건너뛸 때 알림 제목·대상 이름은 로그에 남기지 않아요', async () => {
      const debug = vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
      const { service } = setup({ create: vi.fn().mockResolvedValue(false) });

      await service.notify(INPUT);

      const logged = String(debug.mock.calls[0]?.[0]);
      expect(logged).not.toContain(INPUT.title);
      expect(logged).not.toContain(INPUT.targetName);
      vi.restoreAllMocks();
    });
  });
});

describe('NotificationService.notify — 웹 푸시 연결 (2026-12-30)', () => {
  it('저장했으면 그 사용자에게 푸시를 이어서 보내요 (제목·대상 이름·이동 경로·tag)', async () => {
    const { service, webPush } = setup();

    await service.notify(INPUT);

    expect(webPush.sendToUser).toHaveBeenCalledTimes(1);
    expect(webPush.sendToUser).toHaveBeenCalledWith(7, {
      title: '🍚 급식 SOS가 마감됐어요',
      body: '골목 밥자리',
      url: '/feeding-sos/31',
      tag: 'SOS_CLOSED-31',
    });
  });

  it('받는 사람이 탈퇴해서 저장하지 않았으면(false) 푸시도 보내지 않아요', async () => {
    const { service, webPush } = setup({ create: vi.fn().mockResolvedValue(false) });

    await service.notify(INPUT);

    expect(webPush.sendToUser).not.toHaveBeenCalled();
  });

  it('저장이 실패하면 오류를 던지고 푸시는 보내지 않아요', async () => {
    const { service, webPush } = setup({ create: vi.fn().mockRejectedValue(new Error('db down')) });

    await expect(service.notify(INPUT)).rejects.toThrow('db down');
    expect(webPush.sendToUser).not.toHaveBeenCalled();
  });

  it('푸시가 실패해도 notify는 오류 없이 끝나요 (알림함 저장은 이미 끝났어요)', async () => {
    const { service, webPush, create } = setup();
    webPush.sendToUser.mockRejectedValue(new Error('push down'));
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await expect(service.notify(INPUT)).resolves.toBeUndefined();

    expect(create).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    errorSpy.mockRestore();
  });
});

describe('NotificationService.sendNoticePush (2026-12-30)', () => {
  it('공지 푸시 내용(제목 고정·본문=공지 제목·/notices/:id·tag)으로 모두에게 보내요', async () => {
    const { service, webPush } = setup();

    await service.sendNoticePush({ noticeId: 12, title: '서비스 점검 안내' });

    expect(webPush.sendToAll).toHaveBeenCalledTimes(1);
    expect(webPush.sendToAll).toHaveBeenCalledWith({
      title: '📢 새 공지가 올라왔어요',
      body: '서비스 점검 안내',
      url: '/notices/12',
      tag: 'notice-12',
    });
  });

  it('알림함에는 저장하지 않아요 (공지는 푸시만)', async () => {
    const { service, create } = setup();

    await service.sendNoticePush({ noticeId: 12, title: '공지' });

    expect(create).not.toHaveBeenCalled();
  });

  it('발송이 실패해도 오류를 던지지 않고 로그만 남겨요 (공지 작성은 이미 끝났어요)', async () => {
    const { service, webPush } = setup();
    webPush.sendToAll.mockRejectedValue(new Error('push down'));
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await expect(service.sendNoticePush({ noticeId: 12, title: '공지' })).resolves.toBeUndefined();

    expect(errorSpy).toHaveBeenCalledTimes(1);
    errorSpy.mockRestore();
  });
});

describe('NotificationService.list', () => {
  it('limit보다 1개 더 오면 다음 페이지가 있는 것이라 limit개만 주고 nextCursor를 줘요', async () => {
    // limit 20 → 리포지토리는 21개(id 41~21)를 줘요
    const { service } = setup({ findByUser: vi.fn().mockResolvedValue(makeRows(21, 41)) });

    const result = await service.list(7, { limit: 20 });

    expect(result.items).toHaveLength(20);
    expect(result.items[0]?.id).toBe(41);
    expect(result.items[19]?.id).toBe(22);
    expect(result.nextCursor).toBe(22); // 보여 준 마지막 알림 id (21번째 행이 아님)
  });

  it('정확히 limit개면 마지막 페이지라 nextCursor는 null이에요', async () => {
    const { service } = setup({ findByUser: vi.fn().mockResolvedValue(makeRows(20, 40)) });

    const result = await service.list(7, { limit: 20 });

    expect(result.items).toHaveLength(20);
    expect(result.nextCursor).toBeNull();
  });

  it('알림이 없으면 빈 목록과 null이에요', async () => {
    const { service } = setup();

    expect(await service.list(7, {})).toEqual({ items: [], nextCursor: null });
  });

  it('limit이 없으면 기본 20으로, cursor는 그대로 리포지토리에 넘겨요', async () => {
    const { service, findByUser } = setup();

    await service.list(7, { cursor: 22 });

    expect(findByUser).toHaveBeenCalledWith(7, { cursor: 22, limit: 20 });
  });

  it('시각은 KST(+09:00) 문자열로, 나머지 필드는 그대로 줘요', async () => {
    const { service } = setup({ findByUser: vi.fn().mockResolvedValue(makeRows(1, 5)) });

    const result = await service.list(7, { limit: 20 });

    expect(result.items[0]).toEqual({
      id: 5,
      type: 'SOS_CLOSED',
      title: '🍚 급식 SOS가 마감됐어요',
      targetName: '골목 밥자리',
      targetType: 'SOS',
      targetId: 31,
      isRead: false,
      createdAt: '2026-12-18T19:30:00+09:00',
    });
  });
});

describe('NotificationService.markRead', () => {
  it('내 알림이면 { id, isRead: true }를 줘요', async () => {
    const { service, markRead } = setup({ markRead: vi.fn().mockResolvedValue(1) });

    await expect(service.markRead(7, 31)).resolves.toEqual({ id: 31, isRead: true });
    expect(markRead).toHaveBeenCalledWith(7, 31);
  });

  it('바뀐 행이 없으면(없는 알림 · 남의 알림) 404예요', async () => {
    const { service } = setup({ markRead: vi.fn().mockResolvedValue(0) });

    await expect(service.markRead(7, 999)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('NotificationService.getUnreadCount', () => {
  it('안 읽은 활동 알림 수 + 안 읽은 공지 수를 합쳐서 줘요', async () => {
    const { service } = setup({
      countUnread: vi.fn().mockResolvedValue(3),
      countUnreadNotices: vi.fn().mockResolvedValue(2),
    });

    await expect(service.getUnreadCount(7)).resolves.toEqual({
      activityCount: 3,
      noticeCount: 2,
      totalCount: 5,
    });
  });

  it('둘 다 0이면 모두 0이에요 (빨간 점 없음)', async () => {
    const { service } = setup();

    await expect(service.getUnreadCount(7)).resolves.toEqual({
      activityCount: 0,
      noticeCount: 0,
      totalCount: 0,
    });
  });
});

describe('알림 타입 상수 (01 §6.5)', () => {
  it('활동 알림은 정책 표의 13종이에요 (SOS_CREATED는 2026-12-23 팀 결정으로 추가)', () => {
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
        'SOS_CREATED',
        'SOS_EXPIRED',
        'SOS_REOPENED',
        'SOS_TIME_PASSED',
      ].sort(),
    );
    expect(Object.keys(NOTIFICATION_TYPE)).toHaveLength(13);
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
