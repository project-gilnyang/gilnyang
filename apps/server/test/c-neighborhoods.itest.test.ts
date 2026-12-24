// ══════════════════════════════════════════════════════════════
// 👤 담당: C — findGuardianIdsWithin · 내 활동 동네 통합 테스트 (공용 개발 DB, SSM 터널 필요)
// 📍 이 파일: apps/server/test/c-neighborhoods.itest.test.ts
// 🔨 상태: 구현(2026-12-23) · 내 활동 동네 저장 · 변경 · 삭제 추가(2026-12-24)
// 🔗 협력 및 연결 — neighborhoods.service.ts, neighborhoods.repository.ts
// 📚 근거 — 03 §6.13.
// ══════════════════════════════════════════════════════════════
// 실행: apps/server에서 RUN_DB_ITEST=1 pnpm exec vitest run test/c-neighborhoods.itest.test.ts
// RUN_DB_ITEST가 없으면 건너뛰어요(CI에서는 실행하지 않음).
// 테스트마다 트랜잭션 안에서 데이터를 넣고 항상 롤백해서 DB에 남지 않아요(ID 번호는 건너뜀).
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Tx } from '../src/common/transaction/transaction.types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { NeighborhoodRepository } from '../src/neighborhoods/neighborhoods.repository.js';
import { NeighborhoodService } from '../src/neighborhoods/neighborhoods.service.js';

const RUN = process.env.RUN_DB_ITEST === '1';
const PROVIDER = 'itest-c-nb';
/** 알림의 기준 좌표(응급 고양이 · 밥자리 위치) */
const CENTER = { lat: 37.56, lng: 126.92 };

function readDatabaseUrl(): string {
  const line = readFileSync(new URL('../.env.development', import.meta.url), 'utf8')
    .split('\n')
    .find((l) => l.startsWith('DATABASE_URL='));
  if (!line) throw new Error('DATABASE_URL not found');
  return line
    .slice('DATABASE_URL='.length)
    .trim()
    .replace(/^["']|["']$/g, '');
}

/** 롤백하려고 일부러 던지는 오류 */
class Rollback extends Error {}

describe.runIf(RUN)('C findGuardianIdsWithin (공용 개발 DB)', () => {
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  let userSeq = 0;

  beforeAll(() => {
    prisma = new PrismaService({ get: () => readDatabaseUrl() } as never);
  });

  afterAll(async () => {
    const left = await prisma.db.orm.public.User.where({ provider: PROVIDER }).all();
    console.log(`[확인] 남은 ${PROVIDER} 사용자: ${left.length}명`);
    await prisma.db.close();
  }, 60_000);

  /**
   * 트랜잭션을 열고 끝나면 항상 롤백.
   * 저장소의 조회는 원래 트랜잭션 밖(db)에서 실행돼서, 넣은 데이터가 보이도록 조회만 tx로 연결.
   */
  async function inRollback(
    run: (ctx: { tx: Tx; service: NeighborhoodService }) => Promise<void>,
  ): Promise<void> {
    const promise = prisma.db.transaction(async (tx: Tx) => {
      const txPrisma = {
        db: { raw: prisma.db.raw, query: (plan: Parameters<Tx['query']>[0]) => tx.query(plan) },
      } as unknown as PrismaService;
      const service = new NeighborhoodService(new NeighborhoodRepository(txPrisma));
      await run({ tx, service });
      throw new Rollback();
    });
    await expect(promise).rejects.toBeInstanceOf(Rollback);
  }

  async function createUser(
    tx: Tx,
    options: {
      role?: 'BUTLER' | 'GUARDIAN_BUTLER';
      status?: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';
    } = {},
  ) {
    userSeq += 1;
    const user = await tx.orm.public.User.create({
      provider: PROVIDER,
      socialId: `${runId}-${userSeq}`,
      nickname: `in${runId.slice(0, 4)}${userSeq}`.slice(0, 10),
      role: options.role ?? 'GUARDIAN_BUTLER',
      status: options.status ?? 'ACTIVE',
    });
    return user.id;
  }

  /** 기준 좌표에서 정확히 meters 떨어진 좌표 (PostGIS 측지선 계산) */
  async function pointAway(tx: Tx, meters: number) {
    const plan = prisma.db.raw.sql`
      SELECT ST_Y(p) AS lat, ST_X(p) AS lng
      FROM (
        SELECT ST_Project(
          ST_MakePoint(${CENTER.lng}::float8, ${CENTER.lat}::float8)::geography,
          ${meters}::float8,
          radians(90)
        )::geometry AS p
      ) t`
      .returnsRow({ lat: 'pg/float8@1', lng: 'pg/float8@1' })
      .build();
    const [row] = await tx.query(plan);
    return { lat: row!.lat, lng: row!.lng };
  }

  async function addNeighborhood(tx: Tx, userId: number, slot: 1 | 2, meters: number) {
    const at = await pointAway(tx, meters);
    await tx.orm.public.UserNeighborhood.create({
      userId,
      slot,
      regionCode: `itest-${slot}`,
      regionName: '마포구 연남동',
      lat: at.lat,
      lng: at.lng,
      lockedUntil: new Date(),
    });
  }

  /** 공용 DB의 다른 사용자를 빼고, 이번에 만든 것 중 명단에 나온 id만 남겨요. */
  async function foundAmong(
    service: NeighborhoodService,
    ids: number[],
    options: { excludeUserId?: number } = {},
  ) {
    const found = await service.findGuardianIdsWithin(CENTER.lat, CENTER.lng, 3, options);
    return found.filter((id) => ids.includes(id));
  }

  it('3km 경계: 2,999m는 명단에 있고 3,001m는 없다', async () => {
    await inRollback(async ({ tx, service }) => {
      const near = await createUser(tx);
      await addNeighborhood(tx, near, 1, 2999);
      const far = await createUser(tx);
      await addNeighborhood(tx, far, 1, 3001);

      expect(await foundAmong(service, [near, far])).toEqual([near]);
    });
  }, 60_000);

  it('동네 2곳이 모두 가까워도 한 번만, 하나만 가까워도 포함한다', async () => {
    await inRollback(async ({ tx, service }) => {
      const both = await createUser(tx);
      await addNeighborhood(tx, both, 1, 100);
      await addNeighborhood(tx, both, 2, 200);
      const one = await createUser(tx);
      await addNeighborhood(tx, one, 1, 8000);
      await addNeighborhood(tx, one, 2, 100);

      expect(await foundAmong(service, [both, one])).toEqual([both, one]);
    });
  }, 60_000);

  it('집사 · 정지 · 탈퇴 · 작성자 본인은 빠진다', async () => {
    await inRollback(async ({ tx, service }) => {
      const guardian = await createUser(tx);
      const butler = await createUser(tx, { role: 'BUTLER' });
      const suspended = await createUser(tx, { status: 'SUSPENDED' });
      const withdrawn = await createUser(tx, { status: 'WITHDRAWN' });
      const author = await createUser(tx);
      const all = [guardian, butler, suspended, withdrawn, author];
      for (const userId of all) {
        await addNeighborhood(tx, userId, 1, 100);
      }

      expect(await foundAmong(service, all, { excludeUserId: author })).toEqual([guardian]);
      expect(await foundAmong(service, all)).toEqual([guardian, author]);
    });
  }, 60_000);
});

describe.runIf(RUN)('C 내 활동 동네 저장 · 변경 · 삭제 (공용 개발 DB)', () => {
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);

  beforeAll(() => {
    prisma = new PrismaService({ get: () => readDatabaseUrl() } as never);
  });

  afterAll(async () => {
    await prisma.db.close();
  }, 60_000);

  const values = (regionCode: string, lockedUntil: Date) => ({
    regionCode,
    regionName: '마포구 연남동',
    lat: CENTER.lat,
    lng: CENTER.lng,
    lockedUntil,
  });

  it('잠긴 칸은 안 바뀌고, 지난 칸은 바뀌며, 삭제는 내 것만 지운다', async () => {
    const promise = prisma.db.transaction(async (tx: Tx) => {
      const repository = new NeighborhoodRepository(prisma);
      const [me, other] = await Promise.all(
        [1, 2].map((n) =>
          tx.orm.public.User.create({
            provider: PROVIDER,
            socialId: `${runId}-my-${n}`,
            nickname: `my${runId.slice(0, 5)}${n}`,
            role: 'GUARDIAN_BUTLER',
            status: 'ACTIVE',
          }),
        ),
      );
      const past = new Date(Date.now() - 1000);
      const future = new Date(Date.now() + 86_400_000);
      await repository.create(tx, { userId: me!.id, slot: 2, ...values('b', future) });
      await repository.create(tx, { userId: me!.id, slot: 1, ...values('a', past) });
      await repository.create(tx, { userId: other!.id, slot: 1, ...values('a', past) });

      expect(await repository.changeIfUnlocked(tx, me!.id, 2, values('c', future))).toBe(false);
      expect(await repository.changeIfUnlocked(tx, me!.id, 1, values('d', future))).toBe(true);
      const rows = await repository.findByUser(me!.id, tx);
      expect(rows.map((r) => [r.slot, r.regionCode])).toEqual([
        [1, 'd'],
        [2, 'b'],
      ]);

      await repository.removeAllByUser(tx, me!.id);
      expect(await repository.findByUser(me!.id, tx)).toEqual([]);
      expect(await repository.findByUser(other!.id, tx)).toHaveLength(1);
      throw new Rollback();
    });

    await expect(promise).rejects.toBeInstanceOf(Rollback);
  }, 60_000);
});
