// ══════════════════════════════════════════════════════════════
// 👤 담당: A — WebPushRepository 단위 테스트
// 📍 이 파일: apps/server/src/web-push/web-push.repository.test.ts
// 🔨 상태: 단위 테스트(2026-12-30). Prisma는 가짜 객체예요.
//          실제 SQL(UPSERT의 ON CONFLICT 등)이 맞는지는 확인하지 않았어요(미검증).
// ══════════════════════════════════════════════════════════════
//
// 가짜 Prisma로는 "SQL이 맞는지"를 못 봐요. 어떤 조건·값이 Prisma에 넘어가는지만 확인해요.
//   - saveSubscription: endpoint로 겹침을 판단하고, 겹치면 userId·p256dh·auth만 덮어씀(endpoint는 안 바꿈)
//   - deleteSubscription: userId와 endpoint를 둘 다 걸어서 남의 구독·내 다른 기기 구독을 지우지 않음
//   - setPushEnabled: 내 users 행(id)만 바꾸고 push_enabled 하나만 바꿈

import { describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { PrismaService } from '../database/prisma.service.js';
import { WebPushRepository } from './web-push.repository.js';

const SUBSCRIPTION = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-endpoint-1',
  p256dh: 'test-p256dh-key',
  auth: 'test-auth-secret',
};

function setup() {
  // tx.orm.public.WebPushSubscription.upsert(...) — 구독 저장
  const upsert = vi.fn().mockResolvedValue({ id: 1 });
  // tx.orm.public.User.where({id}).updateAndCount(...) — 켜기·끄기
  const updateAndCount = vi.fn().mockResolvedValue(1);
  const userWhere = vi.fn().mockReturnValue({ updateAndCount });
  const tx = {
    orm: { public: { WebPushSubscription: { upsert }, User: { where: userWhere } } },
  } as unknown as Tx;

  // this.prisma.db.orm.public.WebPushSubscription.where({...}).deleteAndCount() — 구독 삭제(트랜잭션 밖)
  const deleteAndCount = vi.fn().mockResolvedValue(1);
  const subscriptionWhere = vi.fn().mockReturnValue({ deleteAndCount });
  const prisma = {
    db: { orm: { public: { WebPushSubscription: { where: subscriptionWhere } } } },
  } as unknown as PrismaService;

  return {
    repository: new WebPushRepository(prisma),
    tx,
    upsert,
    updateAndCount,
    userWhere,
    deleteAndCount,
    subscriptionWhere,
  };
}

describe('WebPushRepository.saveSubscription', () => {
  it('endpoint가 겹치면 덮어쓰도록 endpoint를 겹침 기준으로 넘겨요', async () => {
    const { repository, tx, upsert } = setup();

    await repository.saveSubscription(tx, 7, SUBSCRIPTION);

    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0]![0].conflictOn).toEqual({ endpoint: SUBSCRIPTION.endpoint });
  });

  it('새로 만들 때는 userId와 구독 3개를 모두 저장해요', async () => {
    const { repository, tx, upsert } = setup();

    await repository.saveSubscription(tx, 7, SUBSCRIPTION);

    expect(upsert.mock.calls[0]![0].create).toEqual({ userId: 7, ...SUBSCRIPTION });
  });

  it('이미 있을 때는 userId·p256dh·auth만 덮어쓰고 endpoint는 바꾸지 않아요', async () => {
    const { repository, tx, upsert } = setup();

    await repository.saveSubscription(tx, 7, SUBSCRIPTION);

    // 한 브라우저에서 계정을 바꿔 구독하면 마지막 사람에게만 가요(정책 01 §6.6)
    expect(upsert.mock.calls[0]![0].update).toEqual({
      userId: 7,
      p256dh: SUBSCRIPTION.p256dh,
      auth: SUBSCRIPTION.auth,
    });
    expect(upsert.mock.calls[0]![0].update).not.toHaveProperty('endpoint');
  });

  it('호출한 쪽의 tx로 저장하고 upsert 결과를 그대로 돌려줘요', async () => {
    const { repository, tx, upsert } = setup();
    upsert.mockResolvedValueOnce({ id: 99 });

    await expect(repository.saveSubscription(tx, 7, SUBSCRIPTION)).resolves.toEqual({ id: 99 });
  });
});

describe('WebPushRepository.deleteSubscription', () => {
  it('내 userId와 endpoint를 둘 다 조건으로 걸어요', async () => {
    const { repository, subscriptionWhere } = setup();

    await repository.deleteSubscription(7, SUBSCRIPTION.endpoint);

    expect(subscriptionWhere).toHaveBeenCalledTimes(1);
    expect(subscriptionWhere).toHaveBeenCalledWith({ userId: 7, endpoint: SUBSCRIPTION.endpoint });
  });

  it('지운 행 수를 돌려줘요(0이면 지울 구독이 없었다는 뜻)', async () => {
    const { repository, deleteAndCount } = setup();
    deleteAndCount.mockResolvedValueOnce(0);

    await expect(repository.deleteSubscription(7, SUBSCRIPTION.endpoint)).resolves.toBe(0);
  });
});

describe('WebPushRepository.setPushEnabled', () => {
  it.each([true, false])('내 users 행의 pushEnabled만 %s로 바꿔요', async (enabled) => {
    const { repository, tx, userWhere, updateAndCount } = setup();

    await repository.setPushEnabled(tx, 7, enabled);

    expect(userWhere).toHaveBeenCalledWith({ id: 7 });
    expect(updateAndCount).toHaveBeenCalledWith({ pushEnabled: enabled });
  });

  it('바뀐 행 수를 돌려줘요(0이면 사용자가 없다는 뜻)', async () => {
    const { repository, tx, updateAndCount } = setup();
    updateAndCount.mockResolvedValueOnce(0);

    await expect(repository.setPushEnabled(tx, 7, true)).resolves.toBe(0);
  });
});
