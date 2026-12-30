// ══════════════════════════════════════════════════════════════
// 👤 담당: A — WebPushService 단위 테스트
// 📍 이 파일: apps/server/src/web-push/web-push.service.test.ts
// 🔨 상태: 단위 테스트(2026-12-30). Prisma·repository는 가짜 객체예요.
//          가짜 transaction은 "롤백"을 흉내 내지 못해요. 오류가 밖으로 나오는지(→ 실제로는 롤백)까지만 봐요(미검증: 실제 롤백).
// ══════════════════════════════════════════════════════════════
//
// 확인하는 것
//   - subscribe  : 구독 저장 → 켜기 순서, 같은 tx 사용, 사용자가 없으면 404가 밖으로 나옴, 트랜잭션이 끝난 뒤에 응답
//   - unsubscribe: 내 userId + endpoint로 삭제, 지울 게 없어도(0행) 성공, 트랜잭션 없이 한 번만 호출
//   - setEnabled : 켜기·끄기 값 그대로 전달, 사용자가 없으면 404, 트랜잭션이 끝난 뒤에 응답

import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { PrismaService } from '../database/prisma.service.js';
import { WebPushRepository } from './web-push.repository.js';
import { WebPushService } from './web-push.service.js';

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
  };

  return {
    service: new WebPushService(prisma, repository as unknown as WebPushRepository),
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
