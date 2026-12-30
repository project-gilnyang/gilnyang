// 담당 E · A7 전용 로컬 임시 DB에서만 실행한다. 서버·실제 알림은 사용하지 않는다.
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AdminInviteCodesRepository } from '../src/admin/invite-codes/invite-codes.repository.js';
import { AdminInviteCodesService } from '../src/admin/invite-codes/invite-codes.service.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { InviteCodesRepository } from '../src/invite-codes/invite-codes.repository.js';
import { InviteCodeService } from '../src/invite-codes/invite-codes.service.js';

function localUrl() {
  const url = process.env.ITEST_DATABASE_URL;
  if (!url) throw new Error('로컬 ITEST_DATABASE_URL이 필요해요.');
  const target = new URL(url);
  if (
    !['postgres:', 'postgresql:'].includes(target.protocol) ||
    !['localhost', '127.0.0.1'].includes(target.hostname) ||
    !/^\/[^/]+_itest$/.test(target.pathname) ||
    target.search ||
    target.hash
  ) {
    throw new Error('추가 연결 옵션 없는 로컬 _itest DB만 허용해요.');
  }
  return url;
}

describe.runIf(process.env.RUN_E_DB_ITEST === '1')('E A7 운영자 초대 코드 (로컬 임시 DB)', () => {
  let prisma: PrismaService;

  let admin: AdminInviteCodesService;
  let adminId: number;
  let verified = false;
  const userIds: number[] = [];
  const notify = vi.fn();
  const codes = new InviteCodeService(new InviteCodesRepository(), { notify } as never);
  const marker = randomUUID().slice(0, 8);
  beforeAll(async () => {
    const url = localUrl();
    prisma = new PrismaService({ get: () => url } as never);
    // localhost로 보이는 공용 DB 터널도 차단하도록 첫 쓰기 전에 접속한 DB 이름을 대조한다.
    const plan = prisma.db.raw.sql`SELECT current_database() AS name`
      .returnsRow({ name: 'pg/text@1' })
      .build();
    const [db] = await prisma.db.query(plan).toArray();
    if (!db?.name.endsWith('_itest') || db.name !== new URL(url).pathname.slice(1))
      throw new Error('로컬 _itest DB 이름 불일치');
    verified = true;

    admin = new AdminInviteCodesService(prisma, new AdminInviteCodesRepository(prisma), codes);
    adminId = (
      await prisma.db.orm.public.Admin.create({
        email: `a7-${randomUUID()}@example.invalid`,
        passwordHash: 'itest-not-a-real-hash',
      })
    ).id;
  }, 60000);

  afterEach(async () => {
    notify.mockClear();

    vi.restoreAllMocks();
    if (!verified) return;
    if (adminId)
      await prisma.db.orm.public.InviteCode.where({ issuerAdminId: adminId }).deleteAndCount();
    if (userIds.length)
      await prisma.db.orm.public.InviteCode.where((c) =>
        c.issuerUserId.in(userIds),
      ).deleteAndCount();
    if (verified && userIds.length) {
      await prisma.db.orm.public.User.where((u) => u.id.in(userIds)).deleteAndCount();
      userIds.length = 0;
    }
  }, 60000);
  afterAll(async () => {
    if (!prisma) return;
    try {
      if (verified && adminId)
        await prisma.db.orm.public.Admin.where({ id: adminId }).deleteAndCount();
    } finally {
      await prisma.db.close();
    }
  }, 60000);

  async function createUser(nickname: string) {
    const uuid = randomUUID();
    const { id } = await prisma.db.orm.public.User.create({
      provider: 'itest-a7',
      socialId: uuid,
      nickname,
      role: 'BUTLER',
      status: 'ACTIVE',
    });
    userIds.push(id);

    return id;
  }
  async function issue() {
    await admin.batch(adminId, { count: 1, memo: marker });
    const { items } = await admin.list({ q: marker });
    return items[0]!;
  }
  it('1·10개 발급과 최신순, 동시각 ID 내림차순, 페이지와 검색 특수 문자', async () => {
    for (const count of [10, 10, 1]) {
      expect(await admin.batch(adminId, { count, memo: marker + 'Cat' })).toEqual({ count });
    }
    await admin.batch(adminId, { count: 1, memo: marker + '%_' });
    const page = await admin.list({ q: marker + 'cat', status: 'UNUSED' });
    expect(page.totalCount).toBe(21);
    expect(page.items).toHaveLength(20);
    const last = await admin.list({ q: marker + 'cat', page: 2 });
    expect(last.items).toHaveLength(1);
    const ids = [...page.items, ...last.items].map((i) => i.id);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
    expect(await admin.list({ q: marker + 'cat', page: 3 })).toEqual({ items: [], totalCount: 21 });
    for (const q of [marker + '%', marker + '%_'])
      expect((await admin.list({ q })).totalCount).toBe(1);
    const row = await prisma.db.orm.public.InviteCode.where({ id: ids[0]! }).first();
    expect(row).toMatchObject({
      issuerType: 'ADMIN',
      issuerAdminId: adminId,
      memo: marker + 'Cat',
      status: 'UNUSED',
    });
  }, 60000);

  it('두 번째 발급 실패 시 첫 INSERT도 롤백한다', async () => {
    const generate = codes.generate.bind(codes);
    vi.spyOn(codes, 'generate')
      .mockImplementationOnce(generate)
      .mockRejectedValueOnce(new Error('rollback'));
    await expect(admin.batch(adminId, { count: 2, memo: marker })).rejects.toThrow('rollback');
    expect((await admin.list({ q: marker })).totalCount).toBe(0);
  });
  it('폐기와 재폐기 시각 유지, 소비 불가', async () => {
    const { id, code } = await issue();
    await admin.revoke(id);
    const find = () => prisma.db.orm.public.InviteCode.where({ id }).first();
    const first = await find();
    expect(first?.revokedAt).toBeInstanceOf(Date);
    await admin.revoke(id);
    expect((await find())?.revokedAt).toEqual(first?.revokedAt);
    expect((await admin.list({ status: 'REVOKED', q: code.toLowerCase() })).totalCount).toBe(1);
    const userId = await createUser(marker);
    expect(await prisma.db.transaction((tx) => codes.consume(tx, code, userId))).toBe(false);
  });

  it('수호집사 발급 코드는 목록에서 제외하고 폐기도 404', async () => {
    const userId = await createUser(marker);
    await prisma.db.orm.public.User.where({ id: userId }).updateAll({ role: 'GUARDIAN_BUTLER' });
    const { id, code } = await prisma.db.transaction((tx) =>
      codes.generate(tx, { issuerType: 'USER', userId }),
    );
    expect((await admin.list({ q: code })).totalCount).toBe(0);
    await expect(admin.revoke(id)).rejects.toMatchObject({ status: 404 });
    expect((await prisma.db.orm.public.InviteCode.where({ id }).first())?.status).toBe('UNUSED');
  });

  it('다른 회원이 사용한 운영자 코드 검색·표시와 탈퇴자 제외, 알림 없음', async () => {
    const { code, id } = await issue();
    const nickname = 'Z' + marker;
    const userId = await createUser(nickname);
    expect(await prisma.db.transaction((tx) => codes.consume(tx, code, userId))).toBe(true);
    expect(notify).not.toHaveBeenCalled();
    const list = await admin.list({ q: nickname.toLowerCase(), status: 'USED' });
    expect(list.items[0]).toMatchObject({
      id,
      usedBy: { userId, nickname },
      usedAt: expect.any(String),
    });
    await expect(admin.revoke(id)).rejects.toMatchObject({ status: 409 });
    await prisma.db.orm.public.User.where({ id: userId }).updateAll({
      status: 'WITHDRAWN',
      nickname: null,
    });
    expect((await admin.list({ q: nickname })).totalCount).toBe(0);
    expect((await admin.list({ q: code })).items[0]?.usedBy).toEqual({ userId, nickname: null });
  });

  it('소비 트랜잭션이 잡은 행 잠금을 폐기 트랜잭션이 기다린 뒤 409', async () => {
    const { id, code } = await issue();
    const userId = await createUser(marker);
    let result: Promise<unknown> | undefined;
    try {
      await prisma.db.transaction(async (tx) => {
        expect(await codes.consume(tx, code, userId)).toBe(true);
        // 별도 db.transaction을 여는 실제 폐기 경로. 첫 tx가 풀리기 전에는 기다리지 않는다.
        result = admin.revoke(id).catch((error: unknown) => error);
        const plan = tx.raw.sql`
        SELECT EXISTS (
          SELECT 1 FROM pg_locks l WHERE NOT l.granted
          AND pg_backend_pid() = ANY(pg_blocking_pids(l.pid))
        ) AS blocked
      `
          .returnsRow({ blocked: 'pg/bool@1' })
          .build();
        for (let i = 0; i < 100; i++) {
          const [row] = await tx.query(plan);
          if (row?.blocked) return;
          await delay(20);
        }
        throw new Error('두 트랜잭션의 잠금 경합을 확인하지 못했어요.');
      });
      expect(await result).toMatchObject({
        status: 409,
        response: { code: 'INVITE_CODE_ALREADY_USED' },
      });
      expect((await admin.list({ q: code })).items[0]?.status).toBe('USED');
    } finally {
      await result;
    }
  }, 60000);
});
