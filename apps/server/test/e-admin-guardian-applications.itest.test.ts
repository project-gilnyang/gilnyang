// 담당 E · 로컬 임시 DB 전용. RUN_E_DB_ITEST=1 및 ITEST_DATABASE_URL을 명시해야 한다.
// 서버를 띄우지 않는다. 알림·S3는 대체하고 D·A·C의 심사 트랜잭션은 실제로 실행한다.
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AdminGuardianApplicationsRepository } from '../src/admin/guardian-applications/guardian-applications.repository.js';
import { AdminGuardianApplicationsService } from '../src/admin/guardian-applications/guardian-applications.service.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { GuardianRepository } from '../src/guardian/guardian.repository.js';
import { GuardianApplicationService } from '../src/guardian/guardian.service.js';
import { NeighborhoodRepository } from '../src/neighborhoods/neighborhoods.repository.js';
import { NeighborhoodService } from '../src/neighborhoods/neighborhoods.service.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersService } from '../src/users/users.service.js';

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

describe.runIf(process.env.RUN_E_DB_ITEST === '1')('E A2 승급 심사 (로컬 임시 DB)', () => {
  let prisma: PrismaService;
  let admin: AdminGuardianApplicationsService;
  let guardian: GuardianApplicationService;
  let adminId: number;
  let verified = false;
  const userIds: number[] = [];
  const repository = new GuardianRepository();
  const notify = vi.fn().mockResolvedValue(undefined);
  const region = {
    regionCode: '1120011400',
    regionName: '성동구 성수동1가',
    lat: 37.54,
    lng: 127.05,
  };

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
    const images = { sign: vi.fn().mockResolvedValue('https://example.invalid/image') } as never;
    guardian = new GuardianApplicationService(
      repository,
      { notify } as never,
      new UsersService(new UsersRepository(prisma), images),
      new NeighborhoodService(new NeighborhoodRepository(prisma)),
      {} as never,
      prisma,
      {} as never,
      { deleteObjects: vi.fn().mockResolvedValue([]) } as never,
    );
    admin = new AdminGuardianApplicationsService(
      prisma,
      new AdminGuardianApplicationsRepository(prisma),
      guardian,
      images,
    );
    adminId = (
      await prisma.db.orm.public.Admin.create({
        email: `a2-${randomUUID()}@example.invalid`,
        passwordHash: 'itest-not-a-real-hash',
      })
    ).id;
  }, 60000);

  afterEach(async () => {
    notify.mockClear();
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

  async function createUser(nickname?: string) {
    const uuid = randomUUID();
    const { id } = await prisma.db.orm.public.User.create({
      provider: 'itest-a2',
      socialId: uuid,
      nickname: nickname ?? uuid.slice(0, 10),
      role: 'BUTLER',
      status: 'ACTIVE',
    });
    userIds.push(id);
    return id;
  }
  function apply(userId: number) {
    return prisma.db.transaction((tx) =>
      repository.createApplication(tx, {
        userId,
        intro: '소개',
        imageKeys: [`private/evidence/${userId}/a.webp`],
        regions: [region],
      }),
    );
  }

  it('접수순 20건과 나머지, 동일 시각 ID 순, 이전 신청 수, 범위 밖 전체 건수', async () => {
    const initial = await admin.list();
    const createdAt = new Date('2000-01-01T00:00:00Z');
    const ids: number[] = [];
    for (let n = 0; n < 21; n++) {
      const userId = await createUser();
      const data = { userId, intro: '소개', createdAt };
      if (n === 0)
        await prisma.db.orm.public.GuardianApplication.create({
          ...data,
          status: 'REJECTED',
          reviewedAt: createdAt,
          reviewedByAdminId: adminId,
        });
      const row = await prisma.db.orm.public.GuardianApplication.create(data);
      ids.push(row.id);
    }
    const first = await admin.list();
    expect(first.totalCount).toBe(initial.totalCount + 21);
    expect(first.items.map((item) => item.id)).toEqual(ids.slice(0, 20));
    expect(first.items[0].previousApplicationCount).toBe(1);
    expect(first.items[1].previousApplicationCount).toBe(0);
    expect((await admin.list({ page: 2 })).items[0].id).toBe(ids[20]);
    expect(await admin.list({ page: first.totalCount + 1 })).toEqual({
      items: [],
      totalCount: first.totalCount,
      pendingCount: first.totalCount,
    });
  }, 60000);

  it('특수 문자 닉네임 검색, 동네 2개와 사진 5장, 필터와 무관한 대기 건수', async () => {
    const prefix = randomUUID().slice(0, 5);
    const id = await createUser(prefix + 'A%_');
    const other = await createUser(prefix + 'AXZ');
    const applicationId = await prisma.db.transaction((tx) =>
      repository.createApplication(tx, {
        userId: id,
        intro: '소개',
        imageKeys: Array.from(
          { length: 5 },
          (_, i) => 'private/evidence/' + id + '/' + i + '.webp',
        ),
        regions: [region, { ...region, regionCode: '1120011500', regionName: '성동구 성수동2가' }],
      }),
    );
    await apply(other);
    const { pendingCount } = await admin.list();
    const q = prefix + 'a%_';
    expect(await admin.list({ q })).toMatchObject({
      totalCount: 1,
      pendingCount,
      items: [
        {
          id: applicationId,
          status: 'PENDING',
          imageCount: 5,
          neighborhoods: [region.regionName, '성동구 성수동2가'],
          reviewedAt: null,
        },
      ],
    });
    expect(await admin.list({ q, status: 'APPROVED' })).toEqual({
      items: [],
      totalCount: 0,
      pendingCount,
    });
    expect(await admin.detail(applicationId)).toMatchObject({ provider: 'itest-a2' });
  });
  it('처리 상태는 처리일 내림차순, 전체는 신청일 내림차순이고 동률은 ID 역순이다', async () => {
    const q = randomUUID().slice(0, 6);
    const userId = await createUser(q + 'AB');
    const ids: number[] = [];
    for (const status of ['REJECTED', 'REJECTED', 'APPROVED', 'APPROVED'] as const) {
      const entry = await prisma.db.orm.public.GuardianApplication.create({
        userId,
        intro: '소개',
        status,
        reviewedByAdminId: adminId,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        reviewedAt: new Date(Date.UTC(2026, 1, 10 - ids.length)),
      });
      ids.push(entry.id);
    }
    for (const status of ['REJECTED', 'APPROVED', 'ALL'] as const) {
      const result = await admin.list({ q, status });
      expect(result.items.map((row) => row.id)).toEqual(
        status === 'ALL'
          ? [...ids].reverse()
          : status === 'REJECTED'
            ? ids.slice(0, 2)
            : ids.slice(2),
      );
    }
  });
  it('반려된 신청도 조회하고, 상세에는 이전 이력만 포함한다', async () => {
    const userId = await createUser();
    const first = await apply(userId);
    await admin.reject(first, adminId);
    const second = await apply(userId);
    expect(await admin.detail(first)).toMatchObject({
      status: 'REJECTED',
      previousApplications: [],
    });
    expect(await admin.detail(second)).toMatchObject({
      userId,
      neighborhoods: [{ slot: 1, regionName: region.regionName }],
      images: [{ sortOrder: 1, url: 'https://example.invalid/image' }],
      previousApplications: [{ id: first, status: 'REJECTED' }],
    });
  });
  it('탈퇴 정리로 삭제된 신청은 404', async () => {
    const userId = await createUser();
    const id = await apply(userId);
    const before = await admin.list({ status: 'ALL' });
    await prisma.db.transaction((tx) => guardian.removeAllByUser(tx, userId));
    expect((await admin.list({ status: 'ALL' })).totalCount).toBe(before.totalCount - 1);
    await expect(admin.detail(id)).rejects.toMatchObject({ status: 404 });
  });
  it('동시 승인·반려 중 하나만 성공하고 알림도 한 번이다', async () => {
    const userId = await createUser();
    const id = await apply(userId);
    const results = await Promise.allSettled([
      admin.approve(id, adminId),
      admin.reject(id, adminId),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((r) => r.status === 'rejected')).toMatchObject({ reason: { status: 409 } });
    expect(notify).toHaveBeenCalledTimes(1);
    const approved = results[0].status === 'fulfilled';
    expect(await admin.detail(id)).toMatchObject({
      status: approved ? 'APPROVED' : 'REJECTED',
      isAlreadyGuardian: approved,
    });
  });
  it('기존 동네로 인한 승인 실패 시 신청과 사용자 변경을 함께 롤백한다', async () => {
    const userId = await createUser();
    const id = await apply(userId);
    const neighborhoods = new NeighborhoodService(new NeighborhoodRepository(prisma));
    await prisma.db.transaction((tx) =>
      neighborhoods.setInitial(tx, userId, [{ ...region, slot: 1 }]),
    );
    await expect(admin.approve(id, adminId)).rejects.toMatchObject({
      status: 409,
      message: '이미 활동 동네가 있어요.',
    });
    expect(await admin.detail(id)).toMatchObject({
      status: 'PENDING',
      isAlreadyGuardian: false,
      reviewedAt: null,
    });
    expect(notify).not.toHaveBeenCalled();
  });
});
