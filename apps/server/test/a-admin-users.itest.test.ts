// 👤 담당: A — 어드민 사용자 관리(`A3`) 목록·상세 쿼리를 진짜 PostgreSQL에서 확인하는 통합 테스트.
// apps/server에서 마이그레이션이 적용된 "로컬 전용 임시 DB(이름이 _itest로 끝남)"에만 실행해요.
// RUN_A_DB_ITEST=1 ITEST_DATABASE_URL=<로컬 _itest URL> ./node_modules/.bin/vitest run test/a-admin-users.itest.test.ts
// .env.development와 DATABASE_URL은 읽지 않고, 호스트가 localhost가 아니거나 실제 DB 이름이 _itest로 끝나지 않으면 쓰기 전에 멈춰요.
//
// 확인하는 것 (가짜 DB 시험으로는 못 보는 SQL의 실제 결과)
//   - 닉네임 부분 일치·대소문자 무시, `%`·`_`는 글자 그대로(이스케이프)
//   - 탈퇴한 사용자는 닉네임 검색과 역할 필터에서 빠지고, 상태 필터(탈퇴)에서는 보여요
//   - 최근 가입순, 20건 페이지와 전체 건수
//   - 냥이 카드·밥자리 수: 삭제한 것은 빼고 운영자 숨김은 포함
//   - 상세: 수호집사 초대 코드·활동 동네 순서, 집사의 최근 승급 신청, 탈퇴한 사용자는 개수만 읽기
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AdminUsersRepository, escapeLikePattern } from '../src/admin/users/users.repository.js';
import { PrismaService } from '../src/database/prisma.service.js';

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

describe.runIf(process.env.RUN_A_DB_ITEST === '1')('A 어드민 사용자 관리 (로컬 임시 DB)', () => {
  let prisma: PrismaService;
  let repository: AdminUsersRepository;
  let verified = false;

  // 이번 실행에서 만든 행의 id만 모아 두었다가 끝나면 그것만 지워요.
  const userIds: number[] = [];
  const catIds: number[] = [];
  const spotIds: number[] = [];
  const applicationIds: number[] = [];
  const inviteCodeIds: number[] = [];
  const neighborhoodIds: number[] = [];

  // 닉네임은 10자 이하라 짧은 꼬리표(영문 4자)를 앞에 붙여 이번 실행의 사용자만 골라내요.
  const runId = randomUUID();
  const tag = runId.replace(/-/g, '').slice(0, 4).toUpperCase();
  const pageTag = runId.replace(/-/g, '').slice(4, 8).toUpperCase();

  let orm: PrismaService['db']['orm']['public'];

  async function createUser(
    nickname: string | null,
    extra: Partial<{
      role: 'BUTLER' | 'GUARDIAN_BUTLER';
      status: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';
      provider: string | null;
      withdrawnAt: Date;
      suspendedAt: Date;
      promotedAt: Date;
      promotionType: 'INVITE_CODE' | 'EVIDENCE';
      inviteCodeIssuedCount: number;
    }> = {},
  ) {
    const user = await orm.User.create({
      provider: extra.provider === undefined ? 'itest-admin-users' : extra.provider,
      socialId: randomUUID(),
      nickname,
      role: extra.role ?? 'BUTLER',
      status: extra.status ?? 'ACTIVE',
      ...(extra.withdrawnAt ? { withdrawnAt: extra.withdrawnAt } : {}),
      ...(extra.suspendedAt ? { suspendedAt: extra.suspendedAt } : {}),
      ...(extra.promotedAt ? { promotedAt: extra.promotedAt } : {}),
      ...(extra.promotionType ? { promotionType: extra.promotionType } : {}),
      ...(extra.inviteCodeIssuedCount !== undefined
        ? { inviteCodeIssuedCount: extra.inviteCodeIssuedCount }
        : {}),
    });
    userIds.push(user.id);
    return user;
  }

  async function createCat(
    authorId: number,
    no: number,
    extra: { hidden?: boolean; deleted?: boolean } = {},
  ) {
    const cat = await orm.Cat.create({
      authorId,
      catalogNo: no,
      name: `itest-${no}`,
      coatCode: 'TABBY',
      attribute: 'SUN',
      earCut: 'NONE',
      lat: 37.5,
      lng: 127,
      regionName: '성수동',
      imageHash: 'a'.repeat(64),
      cutoutImageUrl: `private/itest/${randomUUID()}.png`,
      isHiddenByAdmin: extra.hidden ?? false,
      ...(extra.deleted ? { deletedAt: new Date() } : {}),
    });
    catIds.push(cat.id);
    return cat;
  }

  async function createSpot(authorId: number, extra: { hidden?: boolean; deleted?: boolean } = {}) {
    const spot = await orm.FeedingSpot.create({
      authorId,
      alias: 'itest 밥자리',
      lat: 37.5,
      lng: 127,
      regionName: '성수동',
      address: '서울 성동구 성수동 1',
      isHiddenByAdmin: extra.hidden ?? false,
      ...(extra.deleted ? { deletedAt: new Date() } : {}),
    });
    spotIds.push(spot.id);
    return spot;
  }

  async function listAll(filter: Parameters<AdminUsersRepository['list']>[0]) {
    return repository.list(filter);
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

    repository = new AdminUsersRepository(prisma);
    orm = prisma.db.orm.public;
  }, 60_000);

  afterAll(async () => {
    if (!prisma) return;
    try {
      if (!verified) return;
      // 이번 실행에서 만든 행만, 참조하는 쪽부터 지워요.
      if (inviteCodeIds.length)
        await orm.InviteCode.where((c) => c.id.in(inviteCodeIds)).deleteAndCount();
      if (applicationIds.length) {
        await orm.GuardianApplication.where((a) => a.id.in(applicationIds)).deleteAndCount();
      }
      if (neighborhoodIds.length) {
        await orm.UserNeighborhood.where((n) => n.id.in(neighborhoodIds)).deleteAndCount();
      }
      if (catIds.length) await orm.Cat.where((c) => c.id.in(catIds)).deleteAndCount();
      if (spotIds.length) await orm.FeedingSpot.where((s) => s.id.in(spotIds)).deleteAndCount();
      if (userIds.length) await orm.User.where((u) => u.id.in(userIds)).deleteAndCount();
    } finally {
      await prisma.db.close();
    }
  }, 60_000);

  describe('닉네임 검색', () => {
    let first: { id: number };
    let second: { id: number };
    let withdrawn: { id: number };

    beforeAll(async () => {
      first = await createUser(`${tag}Cat`);
      second = await createUser(`${tag}cat`); // 대소문자만 달라요(닉네임 유일 규칙은 대소문자를 구분해요)
      await createUser(`${tag}a_b`); // 밑줄이 들어 있어요
      await createUser(`${tag}axb`); // `a_b`로 검색했을 때 맞으면 안 돼요
      await createUser(`${tag}100%`); // 퍼센트가 들어 있어요
      withdrawn = await createUser(`${tag}old`, {
        status: 'WITHDRAWN',
        withdrawnAt: new Date(),
      });
    });

    it('부분 일치·대소문자 무시, 최근 가입순으로 줘요', async () => {
      const { items } = await listAll({ q: 'CAT', page: 1 });
      const mine = items.filter((u) => u.nickname?.startsWith(tag));
      expect(mine.map((u) => u.id)).toEqual([second.id, first.id]); // 나중에 가입한 사람이 먼저
    });

    it('`_`는 아무 글자가 아니라 밑줄 글자로만 찾아요', async () => {
      const { items } = await listAll({ q: `${tag}a_b`, page: 1 });
      expect(items.map((u) => u.nickname)).toEqual([`${tag}a_b`]);
    });

    it('`%`는 모든 글자가 아니라 퍼센트 글자로만 찾아요', async () => {
      // 퍼센트 글자가 실제로 들어 있는 닉네임은 찾아요.
      const hit = await listAll({ q: `${tag}100%`, page: 1 });
      expect(hit.items.map((u) => u.nickname)).toEqual([`${tag}100%`]);
      expect(hit.totalCount).toBe(1);

      // `태그%`가 "태그로 시작하는 모든 것"으로 해석되면 이번 실행의 사용자 여러 명이 걸려요. 글자 그대로면 0건이에요.
      const literal = await listAll({ q: `${tag}%`, page: 1 });
      expect(literal).toEqual({ items: [], totalCount: 0 });
    });

    it('탈퇴한 사용자는 닉네임이 남아 있어도 검색에 나오지 않아요', async () => {
      const { items } = await listAll({ q: `${tag}old`, page: 1 });
      expect(items).toEqual([]);

      // 상태를 탈퇴로 고르고 검색어를 넣어도 0건이에요.
      const both = await listAll({ q: `${tag}old`, status: 'WITHDRAWN', page: 1 });
      expect(both).toEqual({ items: [], totalCount: 0 });
    });

    it('검색어 없이 상태를 탈퇴로 고르면 탈퇴한 사용자가 보여요', async () => {
      const { items } = await listAll({ status: 'WITHDRAWN', page: 1 });
      expect(items.map((u) => u.id)).toContain(withdrawn.id);
      expect(items.every((u) => u.status === 'WITHDRAWN')).toBe(true);
    });

    it('이스케이프 함수는 `\\`·`%`·`_`만 바꿔요', () => {
      expect(escapeLikePattern('a_b%c\\d')).toBe('a\\_b\\%c\\\\d');
      expect(escapeLikePattern('고양이')).toBe('고양이');
    });
  });

  describe('역할·상태 필터', () => {
    let guardian: { id: number };
    let suspended: { id: number };
    let withdrawnButler: { id: number };

    beforeAll(async () => {
      guardian = await createUser(`${tag}G1`, { role: 'GUARDIAN_BUTLER' });
      suspended = await createUser(`${tag}S1`, { status: 'SUSPENDED', suspendedAt: new Date() });
      // 탈퇴 사용자의 역할 칸이 남아 있어도 역할 필터에는 나오지 않아야 해요.
      withdrawnButler = await createUser(`${tag}W1`, {
        role: 'BUTLER',
        status: 'WITHDRAWN',
        withdrawnAt: new Date(),
      });
    });

    it('역할=수호집사는 수호집사만 줘요', async () => {
      const { items } = await listAll({ role: 'GUARDIAN_BUTLER', q: tag, page: 1 });
      expect(items.map((u) => u.id)).toEqual([guardian.id]);
    });

    it('역할=집사는 탈퇴한 사용자를 빼요', async () => {
      const { items } = await listAll({ role: 'BUTLER', page: 1 });
      expect(items.every((u) => u.role === 'BUTLER' && u.status !== 'WITHDRAWN')).toBe(true);
      expect(items.map((u) => u.id)).not.toContain(withdrawnButler.id);
    });

    it('상태=정지는 정지한 사용자만 줘요', async () => {
      const { items } = await listAll({ status: 'SUSPENDED', page: 1 });
      expect(items.map((u) => u.id)).toContain(suspended.id);
      expect(items.every((u) => u.status === 'SUSPENDED')).toBe(true);
    });

    it('역할과 상태를 함께 걸면 둘 다 맞는 사용자만 줘요', async () => {
      const { items } = await listAll({
        role: 'GUARDIAN_BUTLER',
        status: 'SUSPENDED',
        q: tag,
        page: 1,
      });
      expect(items).toEqual([]);
    });
  });

  describe('냥이 카드·밥자리 수', () => {
    it('삭제한 것은 빼고 운영자 숨김은 포함해요', async () => {
      const owner = await createUser(`${tag}CNT`);
      await createCat(owner.id, 1);
      await createCat(owner.id, 2, { hidden: true }); // 운영자 숨김 → 포함
      await createCat(owner.id, 3, { deleted: true }); // 삭제 → 제외
      await createSpot(owner.id);
      await createSpot(owner.id, { deleted: true }); // 삭제 → 제외
      await createSpot(owner.id, { hidden: true }); // 운영자 숨김 → 포함

      const { items } = await listAll({ q: `${tag}CNT`, page: 1 });
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({ id: owner.id, cats: 2, feedingSpots: 2 });

      const detail = await repository.findDetail(owner.id);
      expect(detail).toMatchObject({ catCount: 2, spotCount: 2 });
    });

    it('아무것도 없으면 0이에요', async () => {
      const lonely = await createUser(`${tag}ZER`);
      const { items } = await listAll({ q: `${tag}ZER`, page: 1 });
      expect(items[0]).toMatchObject({ id: lonely.id, cats: 0, feedingSpots: 0 });
    });
  });

  describe('페이지', () => {
    it('20건씩 나누고, 전체 건수와 범위를 벗어난 페이지를 처리해요', async () => {
      const created: number[] = [];
      for (let i = 0; i < 25; i += 1) {
        created.push((await createUser(`${pageTag}${String(i).padStart(2, '0')}`)).id);
      }

      const page1 = await listAll({ q: pageTag, page: 1 });
      const page2 = await listAll({ q: pageTag, page: 2 });
      const page3 = await listAll({ q: pageTag, page: 3 });

      expect(page1.totalCount).toBe(25);
      expect(page1.items).toHaveLength(20);
      expect(page2.items).toHaveLength(5);
      expect(page3).toEqual({ items: [], totalCount: 25 });

      // 최근 가입순: 나중에 만든 사용자가 앞에 오고, 두 페이지가 겹치지 않아요.
      const ids = [...page1.items, ...page2.items].map((u) => u.id);
      expect(ids).toEqual([...created].reverse());
    });
  });

  describe('상세', () => {
    it('없는 사용자는 null이에요', async () => {
      expect(await repository.findDetail(2147483647)).toBeNull();
    });

    it('수호집사: 활동 동네는 칸 순서, 초대 코드는 발급 순서로 줘요', async () => {
      const guardian = await createUser(`${tag}GD`, {
        role: 'GUARDIAN_BUTLER',
        promotedAt: new Date('2026-10-04T16:00:00Z'),
        promotionType: 'INVITE_CODE',
        inviteCodeIssuedCount: 2,
      });
      // 칸 2를 먼저 넣어도 칸 1이 앞에 와야 해요.
      for (const [slot, name] of [
        [2, '성수2가3동'],
        [1, '성수1가1동'],
      ] as const) {
        const row = await orm.UserNeighborhood.create({
          userId: guardian.id,
          slot,
          regionCode: `11200${slot}0000`,
          regionName: name,
          lat: 37.5,
          lng: 127,
          lockedUntil: new Date(),
        });
        neighborhoodIds.push(row.id);
      }
      for (const [suffix, status] of [
        ['AAAA', 'USED'],
        ['BBBB', 'UNUSED'],
      ] as const) {
        const row = await orm.InviteCode.create({
          code: `GN-${tag}-${suffix}`,
          issuerType: 'USER',
          issuerUserId: guardian.id,
          status,
          ...(status === 'USED' ? { usedByUserId: guardian.id, usedAt: new Date() } : {}),
        });
        inviteCodeIds.push(row.id);
      }

      const detail = await repository.findDetail(guardian.id);
      expect(detail?.neighborhoods.map((n) => n.regionName)).toEqual(['성수1가1동', '성수2가3동']);
      expect(detail?.inviteCodes.map((c) => [c.code, c.status])).toEqual([
        [`GN-${tag}-AAAA`, 'USED'],
        [`GN-${tag}-BBBB`, 'UNUSED'],
      ]);
      expect(detail?.user).toMatchObject({
        inviteCodeIssuedCount: 2,
        promotionType: 'INVITE_CODE',
      });
    });

    it('집사: 가장 최근 승급 신청을 줘요(반려 뒤 다시 신청했으면 최근 것)', async () => {
      const butler = await createUser(`${tag}BT`);
      const rejected = await orm.GuardianApplication.create({
        userId: butler.id,
        intro: '첫 번째 신청',
        status: 'REJECTED',
        reviewedAt: new Date(),
        createdAt: new Date('2026-11-01T00:00:00Z'),
      });
      const pending = await orm.GuardianApplication.create({
        userId: butler.id,
        intro: '두 번째 신청',
        status: 'PENDING',
        createdAt: new Date('2026-11-10T00:00:00Z'),
      });
      applicationIds.push(rejected.id, pending.id);

      const detail = await repository.findDetail(butler.id);
      expect(detail?.application).toMatchObject({ id: pending.id, status: 'PENDING' });
      expect(detail?.inviteCodes).toEqual([]); // 집사는 초대 코드를 읽지 않아요
    });

    it('탈퇴한 사용자: 승급·동네·초대 코드는 읽지 않고 개수만 줘요', async () => {
      const gone = await createUser(`${tag}GN`, {
        role: 'GUARDIAN_BUTLER',
        status: 'WITHDRAWN',
        withdrawnAt: new Date(),
      });
      await createCat(gone.id, 1);
      const row = await orm.UserNeighborhood.create({
        userId: gone.id,
        slot: 1,
        regionCode: '1120010000',
        regionName: '지워져야하는동',
        lat: 37.5,
        lng: 127,
        lockedUntil: new Date(),
      });
      neighborhoodIds.push(row.id);

      const detail = await repository.findDetail(gone.id);
      expect(detail).toMatchObject({ catCount: 1, spotCount: 0, application: null });
      expect(detail?.neighborhoods).toEqual([]);
      expect(detail?.inviteCodes).toEqual([]);
    });
  });
});
