// 👤 담당: E — 공지 API 저장소 통합 테스트. PR #125와 같은 로컬 전용 실행 조건.
// apps/server에서 마이그레이션이 적용된 전용 임시 DB에만 실행해요.
// RUN_E_DB_ITEST=1 ITEST_DATABASE_URL=<로컬 _itest URL> ./node_modules/.bin/vitest run test/e-notices.itest.test.ts
// .env.development와 DATABASE_URL은 사용하지 않아요.
import { randomUUID } from 'node:crypto';
import { NotFoundException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { NoticePushSender } from '../src/admin/notices/notice-push.sender.js';
import { AdminNoticesRepository } from '../src/admin/notices/notices.repository.js';
import { AdminNoticesService } from '../src/admin/notices/notices.service.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { NoticesRepository } from '../src/notices/notices.repository.js';
import { NoticeService } from '../src/notices/notices.service.js';
import { NotificationsRepository } from '../src/notifications/notifications.repository.js';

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

describe.runIf(process.env.RUN_E_DB_ITEST === '1')('E 공지 (로컬 임시 DB)', () => {
  let prisma: PrismaService;
  let admin: AdminNoticesService;
  let notices: NoticeService;
  let adminId: number;
  let userId: number;
  let verified = false;
  const signedUpAt = new Date('2020-01-01T00:00:00Z');
  const runId = randomUUID();
  const email = `itest-notices-${runId}@example.invalid`;
  const push = { sendNoticePush: vi.fn().mockResolvedValue(undefined) };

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

    admin = new AdminNoticesService(
      prisma,
      new AdminNoticesRepository(prisma),
      push as unknown as NoticePushSender,
    );
    notices = new NoticeService(new NoticesRepository(prisma));
    const orm = prisma.db.orm.public;
    adminId = (await orm.Admin.create({ email, passwordHash: 'itest-not-a-real-hash' })).id;
    userId = (
      await orm.User.create({
        provider: 'itest-notices',
        socialId: runId,
        createdAt: signedUpAt,
        nickname: runId.slice(0, 10),
        role: 'BUTLER',
        status: 'ACTIVE',
      })
    ).id;
  }, 60_000);

  afterAll(async () => {
    if (!prisma) return;
    try {
      if (!verified) return;
      // 이번 실행에서 만든 운영자와 사용자 ID에 해당하는 데이터만 정리해요.
      const orm = prisma.db.orm.public;
      if (adminId) {
        await orm.Notice.where({ createdByAdminId: adminId }).deleteAndCount();
        await orm.Admin.where({ id: adminId }).deleteAndCount();
      }
      if (userId) await orm.User.where({ id: userId }).deleteAndCount();
    } finally {
      await prisma.db.close();
    }
  }, 60_000);

  it('복합 이모지 원문을 저장하고 수정해도 게시일과 작성자를 유지한다', async () => {
    const input = { title: '👨‍👩‍👧'.repeat(40), content: '👨‍👩‍👧'.repeat(2000) };
    const { id } = await admin.create(adminId, input);
    const original = await admin.detail(id);
    expect(original).toMatchObject({ ...input, authorEmail: email });
    await admin.update(id, { title: '수정', content: ' <b>내용</b> ' });
    expect(await admin.detail(id)).toEqual({
      ...original,
      title: '수정',
      content: ' <b>내용</b> ',
    });
    expect(push.sendNoticePush).toHaveBeenCalledTimes(1);
    expect(await prisma.db.orm.public.Notification.where({ userId }).all()).toHaveLength(0);
  });

  it('가입 시각 전·동일·이후 공지의 미읽음 개수가 모든 페이지에서 A의 집계와 같다', async () => {
    const orm = prisma.db.orm.public;
    const counts = new NotificationsRepository(prisma);
    async function create(offset: number) {
      const row = await orm.Notice.create({
        createdByAdminId: adminId,
        title: '가입 경계',
        content: '본문',
        createdAt: new Date(signedUpAt.getTime() + offset),
      });
      return row.id;
    }
    const before = await create(-1);
    const same = await create(0);
    const after = await create(1);
    async function check(afterRead: boolean) {
      const flags = new Map<number, boolean>();
      let cursor: number | undefined;
      do {
        const page = await notices.list(userId, { cursor, limit: 2 });
        for (const item of page.items) flags.set(item.id, item.isRead);
        cursor = page.nextCursor ?? undefined;
      } while (cursor !== undefined);
      expect(flags.get(before)).toBe(true);
      expect(flags.get(same)).toBe(false);
      expect(flags.get(after)).toBe(afterRead);
      expect([...flags.values()].filter((read) => !read)).toHaveLength(
        await counts.countUnreadNotices(userId),
      );
    }
    await check(false);
    const reads = () => orm.NoticeRead.where({ userId, noticeId: before }).all();
    expect(await reads()).toHaveLength(0);
    await notices.detail(userId, before);
    expect(await reads()).toHaveLength(1);
    await check(false);
    await notices.detail(userId, after);
    await check(true);
  });

  it('동시에 두 번 열어도 최초 읽음만 남고 A의 미확인 공지 수가 하나 줄어든다', async () => {
    const { id } = await admin.create(adminId, { title: '읽음', content: '개별 읽음' });
    const counts = new NotificationsRepository(prisma);
    const before = await counts.countUnreadNotices(userId);
    const listItem = async () =>
      (await notices.list(userId, {})).items.find((item) => item.id === id);
    expect(await listItem()).toMatchObject({ isRead: false });
    expect(await counts.countUnreadNotices(userId)).toBe(before);
    const read = () => notices.detail(userId, id);
    await Promise.all([read(), read()]);
    const reads = () => prisma.db.orm.public.NoticeRead.where({ userId, noticeId: id }).all();
    const first = await reads();
    expect(first).toHaveLength(1);
    expect(await listItem()).toMatchObject({ isRead: true });
    const other = await prisma.db.orm.public.User.create({
      provider: 'itest-notices',
      socialId: randomUUID(),
      createdAt: signedUpAt,
      nickname: randomUUID().slice(0, 10),
      role: 'BUTLER',
      status: 'ACTIVE',
    });
    try {
      expect((await notices.list(other.id, {})).items.find((item) => item.id === id)).toMatchObject(
        { isRead: false },
      );
    } finally {
      await prisma.db.orm.public.User.where({ id: other.id }).deleteAndCount();
    }
    await read();
    expect(await reads()).toEqual(first);
    expect(await counts.countUnreadNotices(userId)).toBe(before - 1);
  });

  it('소프트 삭제 후에는 목록·상세·수정에서 제외하고 읽음을 만들지 않는다', async () => {
    const { id } = await admin.create(adminId, { title: '삭제', content: '숨김' });
    await admin.remove(id);
    const stored = await prisma.db.orm.public.Notice.first({ id });
    expect(stored?.deletedAt).toBeInstanceOf(Date);
    await expect(notices.detail(userId, id)).rejects.toBeInstanceOf(NotFoundException);
    await expect(admin.detail(id)).rejects.toBeInstanceOf(NotFoundException);
    await expect(admin.update(id, { title: '변경', content: '불가' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(await prisma.db.orm.public.NoticeRead.where({ noticeId: id }).all()).toHaveLength(0);
    expect((await notices.list(userId, {})).items.map((n) => n.id)).not.toContain(id);
    expect((await admin.list()).items.map((n) => n.id)).not.toContain(id);
  });

  it('사용자 커서와 어드민 20건 페이지가 중복 없이 이어지며 범위 밖은 빈 목록이다', async () => {
    const ids: number[] = [];
    for (let i = 0; i < 21; i++) {
      const { id } = await admin.create(adminId, { title: `목록 ${i}`, content: '본문' });
      ids.unshift(id);
    }
    const first = await notices.list(userId, {});
    expect(first.items.map((n) => n.id)).toEqual(ids.slice(0, 20));
    expect(first.nextCursor).toBe(ids[19]);
    const next = await notices.list(userId, { cursor: ids[19], limit: 1 });
    expect(next.items[0].id).toBe(ids[20]);
    const page = await admin.list();
    expect(page.items.map((n) => n.id)).toEqual(ids.slice(0, 20));
    expect((await admin.list(2)).items[0].id).toBe(ids[20]);
    expect(await admin.list(Math.ceil(page.totalCount / 20) + 1)).toEqual({
      items: [],
      totalCount: page.totalCount,
    });
  }, 30_000);
});
