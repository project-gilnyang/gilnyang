// 담당 E · MY14·MY15 전용 로컬 임시 DB. 실제 알림·서버 없이 확인한다.
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { MyInviteCodesService } from '../src/invite-codes/my-invite-codes.service.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersService } from '../src/users/users.service.js';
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

describe.runIf(process.env.RUN_E_DB_ITEST === '1')(
  'E MY14·15 수호집사 초대 코드 (로컬 임시 DB)',
  () => {
    let prisma: PrismaService;

    let mine: MyInviteCodesService;
    let adminId: number;
    let verified = false;
    const userIds: number[] = [];
    const notify = vi.fn();
    const codes = new InviteCodeService(new InviteCodesRepository(), { notify } as never);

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

      mine = new MyInviteCodesService(
        prisma,
        new UsersService(new UsersRepository(prisma), {} as never),
        codes,
        new InviteCodesRepository(),
      );
      adminId = (
        await prisma.db.orm.public.Admin.create({
          email: `my15-${randomUUID()}@example.invalid`,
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

    async function createUser(role: 'BUTLER' | 'GUARDIAN_BUTLER' = 'GUARDIAN_BUTLER') {
      const uuid = randomUUID();
      const { id } = await prisma.db.orm.public.User.create({
        provider: 'itest-my15',
        socialId: uuid,
        nickname: uuid.slice(0, 10),
        role,
        status: 'ACTIVE',
      });
      userIds.push(id);

      return id;
    }
    const limited = {
      status: 400,
      response: { code: 'INVITE_LIMIT_REACHED', message: '더 이상 발급할 수 없어요.' },
    };
    it('세 개를 순서대로 발급하고 네 번째는 발급 수와 행 수를 유지한다', async () => {
      const id = await createUser();
      const issued = [];
      for (let n = 1; n <= 3; n++) {
        const result = await mine.issue(id);
        expect(result.issuedCount).toBe(n);
        issued.push(result.code);
      }
      await expect(mine.issue(id)).rejects.toMatchObject(limited);
      const list = await mine.list(id);
      expect(list.issuedCount).toBe(3);
      expect(list.items.map((item) => item.code)).toEqual(issued);
    }, 60000);
    it('같은 사용자 네 트랜잭션 중 세 개만 성공한다', async () => {
      const id = await createUser();
      const results = await Promise.allSettled(Array.from({ length: 4 }, () => mine.issue(id)));
      const failures = results.filter((result) => result.status === 'rejected');
      expect(failures).toHaveLength(1);
      expect(failures[0]?.reason).toMatchObject(limited);
      const list = await mine.list(id);
      expect(list.issuedCount).toBe(3);
      expect(list.items).toHaveLength(3);
      expect(new Set(list.items.map((item) => item.code)).size).toBe(3);
    }, 60000);
    it('증가 직후 발급이 실패하면 카운터도 롤백한다', async () => {
      const id = await createUser();
      vi.spyOn(codes, 'generate').mockRejectedValueOnce(new Error('rollback'));
      await expect(mine.issue(id)).rejects.toThrow('rollback');
      expect(await mine.list(id)).toEqual({ issuedCount: 0, items: [] });
    }, 60000);
    it('다른 수호집사·운영자 코드를 제외하고 사용 후에도 한도를 유지하며 사용자는 공개하지 않는다', async () => {
      const id = await createUser();
      const other = await createUser();
      const consumer = await createUser('BUTLER');
      await mine.issue(other);
      await prisma.db.transaction((tx) =>
        codes.generate(tx, { issuerType: 'ADMIN', adminId, memo: null }),
      );
      const { code, createdAt } = await mine.issue(id);
      expect(await prisma.db.transaction((tx) => codes.consume(tx, code, consumer))).toBe(true);
      expect(await mine.list(id)).toStrictEqual({
        issuedCount: 1,
        items: [{ code, status: 'USED', createdAt }],
      });
      await mine.issue(id);
      await mine.issue(id);
      await expect(mine.issue(id)).rejects.toMatchObject(limited);
    }, 60000);
  },
);
