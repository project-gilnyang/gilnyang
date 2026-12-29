// 👤 담당: A — 회원 탈퇴(WithdrawalService + WithdrawalRepository)를 진짜 PostgreSQL에서 확인하는 통합 테스트.
// apps/server에서 마이그레이션이 적용된 "로컬 전용 임시 DB(이름이 _itest로 끝남)"에만 실행해요.
// RUN_A_DB_ITEST=1 ITEST_DATABASE_URL=<로컬 _itest URL> ./node_modules/.bin/vitest run test/a-withdrawal.itest.test.ts
// .env.development와 DATABASE_URL은 읽지 않고, 호스트가 localhost가 아니거나 실제 DB 이름이 _itest로 끝나지 않으면 쓰기 전에 멈춰요.
//
// 확인하는 것 (가짜 DB 시험으로는 못 보는 실제 DB 동작)
//   - 익명화: 개인정보 칸이 NULL이 되고 status=WITHDRAWN, 재가입 차단 해시가 14일 만료로 저장돼요
//   - 알림·웹 푸시 구독은 그 사용자 것만 지워요(다른 사람 것은 그대로)
//   - 같은 사람이 동시에 두 번 탈퇴하면 한 번만 성공하고 나머지는 409
//   - 탈퇴와 겹쳐 알림이 저장돼도(실제 NotificationsRepository) 탈퇴가 끝나면 그 사람의 알림은 남지 않아요
//   - 중간에 실패해 롤백되면 users·차단 기록·알림이 그대로예요
//   - 만료되지 않은 같은 해시가 이미 있어도(upsert) 오류 없이 만료일만 새로 잡아요
//   - Cron ③: 만료된 차단 기록만 지워요
// 다른 담당(B·C·D·E)의 정리 함수는 가짜로 두고 호출 여부만 봐요(각 담당의 itest가 따로 있어요).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createRejoinBlockHash } from '../src/auth/rejoin-block-hash.js';
import { NotificationsRepository } from '../src/notifications/notifications.repository.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { WithdrawalRepository } from '../src/withdrawal/withdrawal.repository.js';
import { WithdrawalService } from '../src/withdrawal/withdrawal.service.js';

function localUrl() {
  const url = process.env.ITEST_DATABASE_URL;
  if (!url) throw new Error('로컬 ITEST_DATABASE_URL이 필요해요.');
  const target = new URL(url);
  if (
    !['postgres:', 'postgresql:'].includes(target.protocol) ||
    !['localhost', '127.0.0.1'].includes(target.hostname) ||
    !target.pathname.endsWith('_itest') ||
    target.search
  ) {
    throw new Error('추가 연결 옵션 없는 로컬 _itest DB만 허용해요.');
  }
  return url;
}

const SALT = 'itest-salt-itest-salt-1234';
const DAY_MS = 24 * 60 * 60 * 1000;

describe.runIf(process.env.RUN_A_DB_ITEST === '1')('A 회원 탈퇴 (로컬 임시 DB)', () => {
  let prisma: PrismaService;
  let orm: PrismaService['db']['orm']['public'];
  let service: WithdrawalService;
  let notifications: NotificationsRepository;
  let usersRepository: UsersRepository;
  let verified = false;

  const userIds: number[] = [];
  const hashes: string[] = [];

  // 다른 담당 함수(가짜). 호출 여부만 봐요.
  const careService = { removeAllByUser: vi.fn(async () => undefined) };
  const spotService = { softDeleteAllByAuthor: vi.fn(async () => undefined) };
  const sosService = { reopenByAcceptor: vi.fn(async () => undefined) };
  const noticeService = { removeReadsByUser: vi.fn(async () => undefined) };
  const neighborhoodService = { removeAllByUser: vi.fn(async () => undefined) };
  const guardianService = { removeAllByUser: vi.fn(async () => undefined) };
  const s3Storage = {
    deleteObjects: vi.fn(async () => [] as string[]),
    deleteByPrefix: vi.fn(async () => [] as string[]),
  };

  const runId = randomUUID();
  const tag = runId.replace(/-/g, '').slice(0, 4).toUpperCase();
  let sequence = 0;

  async function createUser() {
    sequence += 1;
    const user = await orm.User.create({
      provider: 'itest-withdrawal',
      socialId: `${runId}-${sequence}`,
      nickname: `${tag}w${sequence}`,
      profileImageUrl: 'private/profile/0/placeholder.webp',
    });
    userIds.push(user.id);
    return user;
  }

  async function addNotification(userId: number) {
    await orm.Notification.create({
      userId,
      type: 'SOS_CLOSED',
      title: '시험 알림',
      targetName: '시험',
      targetType: null,
      targetId: null,
    });
  }

  async function addSubscription(userId: number) {
    await orm.WebPushSubscription.create({
      userId,
      endpoint: `https://push.example/${randomUUID()}`,
      p256dh: 'p256dh',
      auth: 'auth',
    });
  }

  async function countNotifications(userId: number) {
    const { total } = await orm.Notification.where({ userId }).aggregate((a) => ({
      total: a.count(),
    }));
    return total;
  }
  async function countSubscriptions(userId: number) {
    const { total } = await orm.WebPushSubscription.where({ userId }).aggregate((a) => ({
      total: a.count(),
    }));
    return total;
  }

  function hashOf(user: { id: number }, socialId: string) {
    const hash = createRejoinBlockHash('itest-withdrawal', socialId, SALT);
    hashes.push(hash);
    void user;
    return hash;
  }

  beforeAll(async () => {
    const url = localUrl();
    prisma = new PrismaService({ get: () => url } as never);
    // 포트포워딩을 거친 공용 DB도 localhost로 보일 수 있어 실제 이름을 쓰기 전에 검사해요.
    const plan = prisma.db.raw.sql`SELECT current_database() AS name`
      .returnsRow({ name: 'pg/text@1' })
      .build();
    const [db] = await prisma.db.query(plan).toArray();
    if (!db?.name.endsWith('_itest')) throw new Error('실제 DB가 _itest가 아니어서 중단해요.');
    verified = true;

    orm = prisma.db.orm.public;
    notifications = new NotificationsRepository(prisma);
    usersRepository = new UsersRepository(prisma);
    service = new WithdrawalService(
      prisma,
      new WithdrawalRepository(),
      { get: () => SALT } as never,
      careService as never,
      spotService as never,
      sosService as never,
      noticeService as never,
      neighborhoodService as never,
      guardianService as never,
      s3Storage as never,
    );
  }, 60_000);

  afterAll(async () => {
    if (!prisma) return;
    try {
      if (!verified) return;
      if (hashes.length) {
        await orm.WithdrawnRejoinBlock.where((b) => b.rejoinBlockHash.in(hashes)).deleteAndCount();
      }
      if (userIds.length) {
        await orm.Notification.where((n) => n.userId.in(userIds)).deleteAndCount();
        await orm.WebPushSubscription.where((s) => s.userId.in(userIds)).deleteAndCount();
        await orm.User.where((u) => u.id.in(userIds)).deleteAndCount();
      }
    } finally {
      await prisma.db.close();
    }
  }, 60_000);

  it('익명화 · 차단 해시 · 알림과 푸시 구독 삭제 · 커밋 뒤 S3 삭제', async () => {
    const user = await createUser();
    const other = await createUser();
    await addNotification(user.id);
    await addNotification(user.id);
    await addSubscription(user.id);
    await addNotification(other.id);
    await addSubscription(other.id);
    const hash = hashOf(user, user.socialId as string);
    vi.clearAllMocks();

    const before = Date.now();
    await service.withdraw(user.id);

    const after = await orm.User.first({ id: user.id });
    expect(after).toMatchObject({
      status: 'WITHDRAWN',
      provider: null,
      socialId: null,
      nickname: null,
      profileImageUrl: null,
    });
    expect(after?.withdrawnAt).not.toBeNull();

    const block = await orm.WithdrawnRejoinBlock.first({ rejoinBlockHash: hash });
    expect(block).not.toBeNull();
    const days = ((block?.expiresAt.getTime() ?? 0) - before) / DAY_MS;
    expect(days).toBeGreaterThan(13.99);
    expect(days).toBeLessThan(14.01);

    expect(await countNotifications(user.id)).toBe(0);
    expect(await countSubscriptions(user.id)).toBe(0);
    // 다른 사람 것은 그대로예요.
    expect(await countNotifications(other.id)).toBe(1);
    expect(await countSubscriptions(other.id)).toBe(1);

    expect(careService.removeAllByUser).toHaveBeenCalledTimes(1);
    expect(guardianService.removeAllByUser).toHaveBeenCalledTimes(1);
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledWith('private', `private/profile/${user.id}/`);
  });

  it('같은 사람이 동시에 두 번 탈퇴하면 한 번만 성공하고 나머지는 409', async () => {
    const user = await createUser();
    hashOf(user, user.socialId as string);

    const results = await Promise.allSettled([
      service.withdraw(user.id),
      service.withdraw(user.id),
    ]);

    const ok = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r) => r.status === 'rejected');
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(1);
    expect((failed[0] as PromiseRejectedResult).reason).toMatchObject({
      response: { code: 'ALREADY_WITHDRAWN' },
    });
  });

  it('탈퇴와 겹친 알림 저장이 있어도 탈퇴가 끝나면 알림이 남지 않아요', async () => {
    const user = await createUser();
    hashOf(user, user.socialId as string);
    await addNotification(user.id);

    const notify = () =>
      notifications.create({
        userId: user.id,
        type: 'SOS_CLOSED',
        title: '겹친 알림',
        targetName: '시험',
        targetType: null,
        targetId: null,
      });

    // 탈퇴 1번과 알림 저장 여러 번을 동시에 시작해요(저장 시도가 탈퇴 전·중·후에 섞여요).
    await Promise.all([service.withdraw(user.id), ...Array.from({ length: 12 }, () => notify())]);

    expect(await countNotifications(user.id)).toBe(0);
    expect((await orm.User.first({ id: user.id }))?.status).toBe('WITHDRAWN');
  });

  it('중간에 실패해 롤백되면 users · 차단 기록 · 알림이 그대로예요', async () => {
    const user = await createUser();
    const hash = hashOf(user, user.socialId as string);
    await addNotification(user.id);
    vi.clearAllMocks();
    guardianService.removeAllByUser.mockRejectedValueOnce(new Error('boom'));

    await expect(service.withdraw(user.id)).rejects.toThrow('boom');

    const after = await orm.User.first({ id: user.id });
    expect(after).toMatchObject({ status: 'ACTIVE', provider: 'itest-withdrawal' });
    expect(after?.nickname).not.toBeNull();
    expect(await orm.WithdrawnRejoinBlock.first({ rejoinBlockHash: hash })).toBeNull();
    expect(await countNotifications(user.id)).toBe(1);
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(s3Storage.deleteByPrefix).not.toHaveBeenCalled();
  });

  it('같은 해시의 예전 차단 기록이 남아 있어도 만료일만 새로 잡아요(upsert)', async () => {
    const user = await createUser();
    const hash = hashOf(user, user.socialId as string);
    // 이미 지나간 만료일의 예전 기록을 미리 넣어 둬요(Cron ③이 아직 안 지운 상태).
    await orm.WithdrawnRejoinBlock.create({
      rejoinBlockHash: hash,
      expiresAt: new Date(Date.now() - DAY_MS),
    });

    await service.withdraw(user.id);

    const block = await orm.WithdrawnRejoinBlock.first({ rejoinBlockHash: hash });
    expect(block?.expiresAt.getTime()).toBeGreaterThan(Date.now() + 13 * DAY_MS);
  });

  it('Cron ③: 만료된 차단 기록만 지워요', async () => {
    const expiredHash = `itest-expired-${randomUUID()}`.slice(0, 64);
    const activeHash = `itest-active-${randomUUID()}`.slice(0, 64);
    hashes.push(expiredHash, activeHash);
    await orm.WithdrawnRejoinBlock.create({
      rejoinBlockHash: expiredHash,
      expiresAt: new Date(Date.now() - 1000),
    });
    await orm.WithdrawnRejoinBlock.create({
      rejoinBlockHash: activeHash,
      expiresAt: new Date(Date.now() + DAY_MS),
    });

    const removed = await usersRepository.removeExpiredRejoinBlocks(new Date());

    expect(removed).toBeGreaterThanOrEqual(1);
    expect(await orm.WithdrawnRejoinBlock.first({ rejoinBlockHash: expiredHash })).toBeNull();
    expect(await orm.WithdrawnRejoinBlock.first({ rejoinBlockHash: activeHash })).not.toBeNull();
  });
});
