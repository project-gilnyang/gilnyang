// ══════════════════════════════════════════════════════════════
// 👤 담당: A — WebPushService 단위 테스트
// 📍 이 파일: apps/server/src/web-push/web-push.service.test.ts
// 🔨 상태: 단위 테스트(2026-12-30). Prisma·repository·sender는 가짜 객체예요. 발송(sendToUser·sendToAll) 시험 추가(2026-12-30).
//          가짜 transaction은 "롤백"을 흉내 내지 못해요. 오류가 밖으로 나오는지(→ 실제로는 롤백)까지만 봐요(미검증: 실제 롤백).
// ══════════════════════════════════════════════════════════════
//
// 확인하는 것
//   - subscribe  : 구독 저장 → 켜기 순서, 같은 tx 사용, 사용자가 없으면 404가 밖으로 나옴, 트랜잭션이 끝난 뒤에 응답
//   - unsubscribe: 내 userId + endpoint로 삭제, 지울 게 없어도(0행) 성공, 트랜잭션 없이 한 번만 호출
//   - setEnabled : 켜기·끄기 값 그대로 전달, 사용자가 없으면 404, 트랜잭션이 끝난 뒤에 응답

import { Logger, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { PrismaService } from '../database/prisma.service.js';
import { WebPushRepository } from './web-push.repository.js';
import type { WebPushSender } from './web-push.sender.js';
import { PUSH_SEND_CONCURRENCY, WebPushService } from './web-push.service.js';

const SUBSCRIPTION = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-endpoint-1',
  p256dh: 'test-p256dh-key',
  auth: 'test-auth-secret',
};

function setup() {
  const tx = { name: 'fake-tx' } as unknown as Tx;
  const order: string[] = [];

  // 가짜 transaction: 콜백을 실행하고, 콜백이 다 끝난 "뒤에" 'tx-end'를 기록해요.
  // await을 빼먹으면 서비스가 'tx-end'보다 먼저 끝나서 아래 시험이 잡아내요.
  const transaction = vi.fn(async (callback: (tx: Tx) => Promise<unknown>) => {
    order.push('tx-start');
    const result = await callback(tx);
    // 일부러 한 번 더 기다려서, await 없이 부른 서비스가 먼저 끝나는 것을 드러내요.
    await new Promise((resolve) => setTimeout(resolve, 5));
    order.push('tx-end');
    return result;
  });
  const prisma = { db: { transaction } } as unknown as PrismaService;

  const repository = {
    saveSubscription: vi.fn(async () => {
      order.push('save');
      return { id: 1 };
    }),
    setPushEnabled: vi.fn(async () => {
      order.push('enable');
      return 1;
    }),
    deleteSubscription: vi.fn(async () => 1),
    // 발송용(2026-12-30)
    findTargetsByUser: vi.fn(async () => [] as unknown[]),
    findNoticeTargetsBatch: vi.fn(async () => ({
      targets: [] as unknown[],
      lastUserId: null as number | null,
    })),
    deleteByEndpoint: vi.fn(async () => 1),
  };
  const sender = {
    send: vi.fn(async (_target: { endpoint: string }, _payload: unknown) => {
      return 'sent' as 'sent' | 'gone' | 'failed';
    }),
  };

  return {
    sender,
    service: new WebPushService(
      prisma,
      repository as unknown as WebPushRepository,
      sender as unknown as WebPushSender,
    ),
    tx,
    order,
    transaction,
    repository,
  };
}

describe('WebPushService.subscribe', () => {
  it('구독 저장 → 알림 받기 켜기 순서로, 같은 tx로 호출해요', async () => {
    const { service, tx, order, repository } = setup();

    await service.subscribe(7, SUBSCRIPTION);

    expect(repository.saveSubscription).toHaveBeenCalledWith(tx, 7, SUBSCRIPTION);
    expect(repository.setPushEnabled).toHaveBeenCalledWith(tx, 7, true);
    expect(order.indexOf('save')).toBeLessThan(order.indexOf('enable'));
  });

  it('트랜잭션이 끝난 뒤에 끝나요(await 누락 방지)', async () => {
    const { service, order } = setup();

    await service.subscribe(7, SUBSCRIPTION);

    expect(order).toEqual(['tx-start', 'save', 'enable', 'tx-end']);
  });

  it('사용자가 없으면(바뀐 행 0) 404가 밖으로 나와요 — 트랜잭션이 취소되도록', async () => {
    const { service, repository } = setup();
    repository.setPushEnabled.mockResolvedValueOnce(0);

    await expect(service.subscribe(7, SUBSCRIPTION)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('저장이 실패하면 켜기는 부르지 않고 오류를 그대로 올려요', async () => {
    const { service, repository } = setup();
    repository.saveSubscription.mockRejectedValueOnce(new Error('db error'));

    await expect(service.subscribe(7, SUBSCRIPTION)).rejects.toThrow('db error');
    expect(repository.setPushEnabled).not.toHaveBeenCalled();
  });
});

describe('WebPushService.unsubscribe', () => {
  it('내 userId와 endpoint로 삭제해요', async () => {
    const { service, repository } = setup();

    await service.unsubscribe(7, { endpoint: SUBSCRIPTION.endpoint });

    expect(repository.deleteSubscription).toHaveBeenCalledTimes(1);
    expect(repository.deleteSubscription).toHaveBeenCalledWith(7, SUBSCRIPTION.endpoint);
  });

  it('지울 구독이 없어도(0행) 오류 없이 성공해요', async () => {
    const { service, repository } = setup();
    repository.deleteSubscription.mockResolvedValueOnce(0);

    await expect(
      service.unsubscribe(7, { endpoint: SUBSCRIPTION.endpoint }),
    ).resolves.toBeUndefined();
  });

  it('트랜잭션을 열지 않아요(DB 문장이 하나예요)', async () => {
    const { service, transaction } = setup();

    await service.unsubscribe(7, { endpoint: SUBSCRIPTION.endpoint });

    expect(transaction).not.toHaveBeenCalled();
  });
});

describe('WebPushService.setEnabled', () => {
  it.each([true, false])(
    'enabled=%s를 그대로 전달해요(구독은 건드리지 않아요)',
    async (enabled) => {
      const { service, tx, repository } = setup();

      await service.setEnabled(7, enabled);

      expect(repository.setPushEnabled).toHaveBeenCalledWith(tx, 7, enabled);
      expect(repository.saveSubscription).not.toHaveBeenCalled();
      expect(repository.deleteSubscription).not.toHaveBeenCalled();
    },
  );

  it('트랜잭션이 끝난 뒤에 끝나요(await 누락 방지)', async () => {
    const { service, order } = setup();

    await service.setEnabled(7, false);

    expect(order).toEqual(['tx-start', 'enable', 'tx-end']);
  });

  it('사용자가 없으면(바뀐 행 0) 404가 밖으로 나와요', async () => {
    const { service, repository } = setup();
    repository.setPushEnabled.mockResolvedValueOnce(0);

    await expect(service.setEnabled(7, true)).rejects.toBeInstanceOf(NotFoundException);
  });
});

// ── 발송 (2026-12-30) ──────────────────────────────────────────────────────

const PAYLOAD = { title: '제목', body: '본문', url: '/me', tag: 'tag-1' };

function makeTargets(count: number, prefix = 'e') {
  return Array.from({ length: count }, (_, i) => ({
    endpoint: `https://push.example/${prefix}${i}`,
    p256dh: `p${i}`,
    auth: `a${i}`,
  }));
}

describe('WebPushService.sendToUser', () => {
  it('그 사용자의 구독마다 같은 내용을 보내요', async () => {
    const { service, repository, sender } = setup();
    const targets = makeTargets(2);
    repository.findTargetsByUser.mockResolvedValue(targets);

    await service.sendToUser(7, PAYLOAD);

    expect(repository.findTargetsByUser).toHaveBeenCalledWith(7);
    expect(sender.send).toHaveBeenCalledTimes(2);
    expect(sender.send).toHaveBeenCalledWith(targets[0], PAYLOAD);
    expect(sender.send).toHaveBeenCalledWith(targets[1], PAYLOAD);
  });

  it('보낼 구독이 없으면(푸시를 껐거나 구독 없음) 아무것도 보내지 않아요', async () => {
    const { service, sender } = setup();

    await service.sendToUser(7, PAYLOAD);

    expect(sender.send).not.toHaveBeenCalled();
  });

  it('푸시 서버가 gone(410·404)이라고 한 구독만 지워요', async () => {
    const { service, repository, sender } = setup();
    const targets = makeTargets(3);
    repository.findTargetsByUser.mockResolvedValue(targets);
    sender.send.mockImplementation(async (target: { endpoint: string }) =>
      target.endpoint.endsWith('e1') ? 'gone' : 'sent',
    );

    await service.sendToUser(7, PAYLOAD);

    expect(repository.deleteByEndpoint).toHaveBeenCalledTimes(1);
    expect(repository.deleteByEndpoint).toHaveBeenCalledWith(targets[1]!.endpoint);
  });

  it('일시 실패(failed)한 구독은 지우지 않아요', async () => {
    const { service, repository, sender } = setup();
    repository.findTargetsByUser.mockResolvedValue(makeTargets(2));
    sender.send.mockResolvedValue('failed');

    await service.sendToUser(7, PAYLOAD);

    expect(repository.deleteByEndpoint).not.toHaveBeenCalled();
  });

  it('구독 삭제가 실패해도 오류를 던지지 않고, 나머지 구독은 계속 보내요', async () => {
    const { service, repository, sender } = setup();
    repository.findTargetsByUser.mockResolvedValue(makeTargets(3));
    sender.send.mockResolvedValue('gone');
    repository.deleteByEndpoint.mockRejectedValueOnce(new Error('db down'));
    const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    await expect(service.sendToUser(7, PAYLOAD)).resolves.toBeUndefined();

    expect(sender.send).toHaveBeenCalledTimes(3);
    expect(repository.deleteByEndpoint).toHaveBeenCalledTimes(3);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });

  it('구독 조회가 실패하면 오류를 그대로 던져요 (notify가 로그로 받아요)', async () => {
    const { service, repository } = setup();
    repository.findTargetsByUser.mockRejectedValue(new Error('db down'));

    await expect(service.sendToUser(7, PAYLOAD)).rejects.toThrow('db down');
  });

  it(`동시에 보내는 수는 ${PUSH_SEND_CONCURRENCY}개로 나눠요`, async () => {
    const { service, repository, sender } = setup();
    repository.findTargetsByUser.mockResolvedValue(makeTargets(PUSH_SEND_CONCURRENCY + 10));
    let inFlight = 0;
    let maxInFlight = 0;
    sender.send.mockImplementation(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight -= 1;
      return 'sent';
    });

    await service.sendToUser(7, PAYLOAD);

    expect(sender.send).toHaveBeenCalledTimes(PUSH_SEND_CONCURRENCY + 10);
    expect(maxInFlight).toBe(PUSH_SEND_CONCURRENCY);
  });
});

describe('WebPushService.sendToAll', () => {
  it('묶음을 이어 읽으며(마지막 사용자 id 다음부터) 끝날 때까지 모두 보내요', async () => {
    const { service, repository, sender } = setup();
    repository.findNoticeTargetsBatch
      .mockResolvedValueOnce({ targets: makeTargets(2, 'a'), lastUserId: 10 })
      .mockResolvedValueOnce({ targets: makeTargets(1, 'b'), lastUserId: 25 })
      .mockResolvedValueOnce({ targets: [], lastUserId: null });

    await service.sendToAll(PAYLOAD);

    expect(repository.findNoticeTargetsBatch.mock.calls).toEqual([[0], [10], [25]]);
    expect(sender.send).toHaveBeenCalledTimes(3);
  });

  it('대상이 한 명도 없으면 아무것도 보내지 않고 한 번만 조회해요', async () => {
    const { service, repository, sender } = setup();

    await service.sendToAll(PAYLOAD);

    expect(repository.findNoticeTargetsBatch).toHaveBeenCalledTimes(1);
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('gone인 구독은 공지 발송 중에도 지워요', async () => {
    const { service, repository, sender } = setup();
    const targets = makeTargets(2);
    repository.findNoticeTargetsBatch
      .mockResolvedValueOnce({ targets, lastUserId: 5 })
      .mockResolvedValueOnce({ targets: [], lastUserId: null });
    sender.send.mockResolvedValue('gone');

    await service.sendToAll(PAYLOAD);

    expect(repository.deleteByEndpoint).toHaveBeenCalledTimes(2);
  });
});
