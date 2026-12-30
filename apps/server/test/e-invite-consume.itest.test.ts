// 👤 담당: E — 초대 코드 consume · 공지 읽음 삭제 DB 통합 테스트
// ⚠️ 공용 개발 DB · 운영 DB에서는 실행하지 않아요. 로컬 임시 DB에서만 실행해요.
//
// 실행 방법(apps/server, 로컬 PostgreSQL 예: Postgres.app):
//   1) 이름이 `_itest`로 끝나는 임시 DB를 만들어요.
//      createdb -h localhost gilnyang_e_$(date +%s)_itest
//   2) 그 DB에만 마이그레이션을 적용해요(--no-advance-ref: 저장소의 ref 파일을 바꾸지 않음).
//      DATABASE_URL=<url> pnpm exec prisma db migrate --db <url> --no-advance-ref
//   3) E 전용 플래그로 실행해요.
//      RUN_E_DB_ITEST=1 ITEST_DATABASE_URL=postgresql://<사용자>@localhost:5432/<이름>_itest \
//        pnpm exec vitest run test/e-invite-consume.itest.test.ts
//   4) 끝나면 임시 DB를 지워요. dropdb -h localhost <이름>_itest
//
// 안전장치(하나라도 어기면 아무것도 쓰기 전에 중단해요):
// - 플래그는 E 전용 RUN_E_DB_ITEST예요. B · D가 RUN_DB_ITEST=1로 자기 테스트를 돌려도 이 파일은 건너뛰어요.
// - .env.development의 DATABASE_URL을 읽지 않고 ITEST_DATABASE_URL만 받아요.
// - 호스트가 localhost · 127.0.0.1이어야 해요. SSM 포트포워딩한 공용 DB도 localhost로 보이므로
//   연결 직후 current_database()가 `_itest`로 끝나는지 한 번 더 확인해요.
// - 테스트 데이터는 provider='itest-e' 사용자 · 'itest-e-' 운영자에 묶어서 넣고, 시작 · 끝에 그 데이터만 지워요.
import { randomInt, randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaService } from '../src/database/prisma.service.js';
import { InviteCodesRepository } from '../src/invite-codes/invite-codes.repository.js';
import { InviteCodeService } from '../src/invite-codes/invite-codes.service.js';
import { NoticesRepository } from '../src/notices/notices.repository.js';
import { NoticeService } from '../src/notices/notices.service.js';
import { NotificationsRepository } from '../src/notifications/notifications.repository.js';
import { NotificationService } from '../src/notifications/notifications.service.js';

const RUN = process.env.RUN_E_DB_ITEST === '1';
const DB_NAME_SUFFIX = '_itest';
const PROVIDER = 'itest-e';
const ADMIN_EMAIL_PREFIX = 'itest-e-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** 로컬 임시 DB 주소만 받아요. 다른 주소면 실행을 거부해요(공용 DB 보호). */
function readLocalDatabaseUrl(): string {
  const url = process.env.ITEST_DATABASE_URL;
  if (!url) throw new Error('ITEST_DATABASE_URL이 필요해요(로컬 임시 DB).');
  const host = new URL(url).hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') {
    throw new Error(`로컬 DB만 허용해요. 받은 호스트: ${host}`);
  }
  return url;
}

function randomCode(): string {
  const pick = () =>
    Array.from({ length: 4 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
  return `GN-${pick()}-${pick()}`;
}

/** 연결된 DB 이름이 `_itest`로 끝나지 않으면 던져요. 쓰기 전에 불러요. */
async function assertItestDatabase(prisma: PrismaService): Promise<string> {
  const plan = prisma.db.raw.sql`SELECT current_database() AS name`
    .returnsRow({ name: 'pg/text@1' })
    .build();
  const rows = await prisma.db.query(plan).toArray();
  const name = rows[0]?.name;
  if (typeof name !== 'string' || !name.endsWith(DB_NAME_SUFFIX)) {
    throw new Error(
      `DB 이름이 '${DB_NAME_SUFFIX}'로 끝나지 않아 중단해요(받은 이름: ${String(name)}). 공용 · 운영 DB일 수 있어요.`,
    );
  }
  return name;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe.runIf(RUN)('E 초대 코드 consume · 공지 읽음 삭제 (로컬 임시 DB)', () => {
  let prisma: PrismaService;
  let inviteCodes: InviteCodeService;
  let notices: NoticeService;
  const runId = randomUUID().slice(0, 8);
  let seq = 0;

  async function cleanup() {
    const db = prisma.db.orm.public;
    const users = await db.User.where({ provider: PROVIDER }).select('id').all();
    const userIds = users.map((u) => u.id);
    const admins = await db.Admin.where((a) => a.email.like(`${ADMIN_EMAIL_PREFIX}%`))
      .select('id')
      .all();
    const adminIds = admins.map((a) => a.id);
    if (userIds.length > 0) {
      await db.Notification.where((n) => n.userId.in(userIds)).deleteAndCount();
      await db.NoticeRead.where((r) => r.userId.in(userIds)).deleteAndCount();
      await db.InviteCode.where((c) => c.issuerUserId.in(userIds)).deleteAndCount();
      await db.InviteCode.where((c) => c.usedByUserId.in(userIds)).deleteAndCount();
    }
    if (adminIds.length > 0) {
      await db.InviteCode.where((c) => c.issuerAdminId.in(adminIds)).deleteAndCount();
      await db.Notice.where((n) => n.createdByAdminId.in(adminIds)).deleteAndCount();
    }
    if (userIds.length > 0) await db.User.where({ provider: PROVIDER }).deleteAndCount();
    if (adminIds.length > 0) await db.Admin.where((a) => a.id.in(adminIds)).deleteAndCount();
  }

  async function createUser(
    role: 'BUTLER' | 'GUARDIAN_BUTLER' = 'BUTLER',
    status: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN' = 'ACTIVE',
  ) {
    seq += 1;
    return prisma.db.orm.public.User.create({
      provider: PROVIDER,
      socialId: `${runId}-${seq}`,
      nickname: `ie${runId.slice(0, 4)}${seq}`.slice(0, 10),
      role,
      status,
    });
  }

  async function createAdmin() {
    seq += 1;
    return prisma.db.orm.public.Admin.create({
      email: `${ADMIN_EMAIL_PREFIX}${runId}-${seq}@example.invalid`,
      passwordHash: 'itest-not-a-real-hash',
    });
  }

  async function createUserCode(issuerUserId: number) {
    return prisma.db.orm.public.InviteCode.create({
      code: randomCode(),
      issuerType: 'USER',
      issuerUserId,
    });
  }

  async function inviteUsedOf(userId: number) {
    return prisma.db.orm.public.Notification.where({ userId, type: 'INVITE_USED' }).all();
  }

  /** consume을 한 트랜잭션으로 실행해요(D 승급 A처럼). */
  function consumeInTx(code: string, userId: number) {
    return prisma.db.transaction((tx) => inviteCodes.consume(tx, code, userId));
  }

  beforeAll(async () => {
    prisma = new PrismaService({ get: () => readLocalDatabaseUrl() } as never);
    try {
      // 첫 쓰기(cleanup의 삭제)보다 먼저 확인해요.
      await assertItestDatabase(prisma);
    } catch (error) {
      await prisma.db.close();
      throw error;
    }
    inviteCodes = new InviteCodeService(
      new InviteCodesRepository(),
      new NotificationService(new NotificationsRepository(prisma), {
        sendToUser: async () => undefined, // 이 시험은 알림함 저장만 봐요(웹 푸시는 보내지 않아요).
      } as never),
    );
    notices = new NoticeService(new NoticesRepository(prisma));
    await cleanup();
  }, 60_000);

  afterAll(async () => {
    // beforeAll에서 DB 확인이 실패했으면 연결이 이미 닫혀 있어요. 아무것도 하지 않아요.
    if (!inviteCodes) return;
    await cleanup();
    const left = await prisma.db.orm.public.User.where({ provider: PROVIDER }).all();
    console.log(`[정리] 남은 itest-e 사용자: ${left.length}명`);
    await prisma.db.close();
  }, 60_000);

  it('성공: USED · 사용자 · 시각이 기록되고, 발급자에게 INVITE_USED가 1번 저장된다', async () => {
    const issuer = await createUser('GUARDIAN_BUTLER');
    const user = await createUser();
    const invite = await createUserCode(issuer.id);

    expect(await consumeInTx(invite.code, user.id)).toBe(true);

    const row = await prisma.db.orm.public.InviteCode.first({ id: invite.id });
    expect(row?.status).toBe('USED');
    expect(row?.usedByUserId).toBe(user.id);
    expect(row?.usedAt).toBeInstanceOf(Date);
    const sent = await inviteUsedOf(issuer.id);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      title: '🔑 초대 코드가 사용됐어요',
      targetName: '초대 코드',
      targetType: 'INVITE_CODES',
      targetId: null,
    });
  });

  it('동시에 5명이 같은 코드를 쓰면 1명만 성공하고 알림도 1번만 저장된다', async () => {
    const issuer = await createUser('GUARDIAN_BUTLER');
    const users = await Promise.all(Array.from({ length: 5 }, () => createUser()));
    const invite = await createUserCode(issuer.id);

    // 각자 트랜잭션을 열고, 사용 후 잠깐 기다려 다른 요청이 같은 행에서 기다리게 해요.
    const results = await Promise.all(
      users.map((u) =>
        prisma.db.transaction(async (tx) => {
          const ok = await inviteCodes.consume(tx, invite.code, u.id);
          await sleep(150);
          return ok;
        }),
      ),
    );

    expect(results.filter(Boolean)).toHaveLength(1);
    const winner = users[results.indexOf(true)];
    const row = await prisma.db.orm.public.InviteCode.first({ id: invite.id });
    expect(row?.usedByUserId).toBe(winner?.id);
    expect(await inviteUsedOf(issuer.id)).toHaveLength(1);
  });

  it('이미 사용된 코드 · 없는 코드는 false', async () => {
    const issuer = await createUser('GUARDIAN_BUTLER');
    const [first, second] = [await createUser(), await createUser()];
    const invite = await createUserCode(issuer.id);

    expect(await consumeInTx(invite.code, first.id)).toBe(true);
    expect(await consumeInTx(invite.code, second.id)).toBe(false);
    expect(await consumeInTx('GN-ZZZZ-ZZZZ', second.id)).toBe(false);
    const row = await prisma.db.orm.public.InviteCode.first({ id: invite.id });
    expect(row?.usedByUserId).toBe(first.id);
  });

  it('정지 발급자의 코드는 false이고 UNUSED로 남으며, 정지가 풀리면 다시 쓸 수 있다', async () => {
    const issuer = await createUser('GUARDIAN_BUTLER', 'SUSPENDED');
    const user = await createUser();
    const invite = await createUserCode(issuer.id);

    expect(await consumeInTx(invite.code, user.id)).toBe(false);
    expect((await prisma.db.orm.public.InviteCode.first({ id: invite.id }))?.status).toBe('UNUSED');
    expect(await inviteUsedOf(issuer.id)).toHaveLength(0);

    await prisma.db.orm.public.User.where({ id: issuer.id }).updateAndCount({ status: 'ACTIVE' });
    expect(await consumeInTx(invite.code, user.id)).toBe(true);
    expect(await inviteUsedOf(issuer.id)).toHaveLength(1);
  });

  it('탈퇴 발급자의 코드는 사용되지만(true) 알림은 저장되지 않는다', async () => {
    const issuer = await createUser('GUARDIAN_BUTLER', 'WITHDRAWN');
    const user = await createUser();
    const invite = await createUserCode(issuer.id);

    expect(await consumeInTx(invite.code, user.id)).toBe(true);
    expect((await prisma.db.orm.public.InviteCode.first({ id: invite.id }))?.status).toBe('USED');
    expect(await inviteUsedOf(issuer.id)).toHaveLength(0);
  });

  it('운영자 코드는 사용되지만(true) 알림은 없다. 회수(REVOKED)된 운영자 코드는 false', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const code = await prisma.db.orm.public.InviteCode.create({
      code: randomCode(),
      issuerType: 'ADMIN',
      issuerAdminId: admin.id,
    });
    const revoked = await prisma.db.orm.public.InviteCode.create({
      code: randomCode(),
      issuerType: 'ADMIN',
      issuerAdminId: admin.id,
      status: 'REVOKED',
      revokedAt: new Date(),
    });

    expect(await consumeInTx(code.code, user.id)).toBe(true);
    expect(await consumeInTx(revoked.code, user.id)).toBe(false);
    expect(
      await prisma.db.orm.public.Notification.where({ type: 'INVITE_USED', userId: user.id }).all(),
    ).toHaveLength(0);
  });

  it('consume 뒤 트랜잭션이 롤백되면 코드는 UNUSED로 남고 알림도 없다', async () => {
    const issuer = await createUser('GUARDIAN_BUTLER');
    const user = await createUser();
    const invite = await createUserCode(issuer.id);

    await expect(
      prisma.db.transaction(async (tx) => {
        expect(await inviteCodes.consume(tx, invite.code, user.id)).toBe(true);
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');

    expect((await prisma.db.orm.public.InviteCode.first({ id: invite.id }))?.status).toBe('UNUSED');
    expect(await inviteUsedOf(issuer.id)).toHaveLength(0);
  });

  it('removeReadsByUser는 그 사용자의 공지 읽음만 지운다', async () => {
    const admin = await createAdmin();
    const [target, other] = [await createUser(), await createUser()];
    const notice = await prisma.db.orm.public.Notice.create({
      title: 'itest 공지',
      content: 'itest 본문',
      createdByAdminId: admin.id,
    });
    await prisma.db.orm.public.NoticeRead.create({ userId: target.id, noticeId: notice.id });
    await prisma.db.orm.public.NoticeRead.create({ userId: other.id, noticeId: notice.id });

    await prisma.db.transaction((tx) => notices.removeReadsByUser(tx, target.id));
    // 지울 것이 없어도 오류 없음
    await prisma.db.transaction((tx) => notices.removeReadsByUser(tx, target.id));

    expect(await prisma.db.orm.public.NoticeRead.where({ userId: target.id }).all()).toHaveLength(
      0,
    );
    expect(await prisma.db.orm.public.NoticeRead.where({ userId: other.id }).all()).toHaveLength(1);
  });
});
