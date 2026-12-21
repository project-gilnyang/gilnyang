// 👤 담당: B — 동시성 · Cron ④ 통합 테스트 (공용 개발 DB, SSM 터널 필요)
// 실행: apps/server에서 RUN_DB_ITEST=1 pnpm exec vitest run test/b-concurrency.itest.test.ts
// RUN_DB_ITEST가 없으면 건너뛰어요(CI에서는 실행하지 않음). S3는 가짜로 대신해요.
// 테스트 데이터는 provider='itest' 사용자에 묶어서 넣고, 시작 · 끝에 그 데이터만 지워요.
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { CatAnalysesRepository } from '../src/cat-analyses/cat-analyses.repository.js';
import { CatAnalysesScheduler } from '../src/cat-analyses/cat-analyses.scheduler.js';
import { CatsRepository } from '../src/cats/cats.repository.js';
import type { Tx } from '../src/common/transaction/transaction.types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import type { S3StorageService } from '../src/uploads/s3-storage.service.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersService } from '../src/users/users.service.js';

const RUN = process.env.RUN_DB_ITEST === '1';
const PROVIDER = 'itest';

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

describe.runIf(RUN)('B 동시성 · Cron ④ (공용 개발 DB)', () => {
  let prisma: PrismaService;
  let cats: CatsRepository;
  let analyses: CatAnalysesRepository;
  let users: UsersService;
  const runId = randomUUID().slice(0, 8);

  async function cleanup() {
    const db = prisma.db.orm.public;
    const users = await db.User.where({ provider: PROVIDER }).select('id').all();
    const ids = users.map((u) => u.id);
    if (ids.length === 0) return;
    await db.CatCare.where((c) => c.userId.in(ids)).deleteAndCount();
    const testCats = await db.Cat.where((c) => c.authorId.in(ids))
      .select('id')
      .all();
    if (testCats.length > 0) {
      await db.CatCare.where((c) => c.catId.in(testCats.map((c) => c.id))).deleteAndCount();
      await db.Cat.where((c) => c.authorId.in(ids)).deleteAndCount();
    }
    await db.CatAnalysis.where((a) => a.userId.in(ids)).deleteAndCount();
    await db.User.where({ provider: PROVIDER }).deleteAndCount();
  }

  async function createUser(n: number) {
    return prisma.db.orm.public.User.create({
      provider: PROVIDER,
      socialId: `${runId}-${n}`,
      nickname: `it${runId.slice(0, 4)}${n}`.slice(0, 10),
    });
  }

  async function createAnalysis(userId: number, tag: string, opts: { expired?: boolean } = {}) {
    const hash = (runId + tag).padEnd(64, '0').slice(0, 64);
    return prisma.db.orm.public.CatAnalysis.create({
      userId,
      status: 'SUCCEEDED',
      sourceImageUrl: `private/itest/${runId}/${tag}.webp`,
      imageHash: hash,
      cutoutImageUrl: `https://img.gilnyang.com/itest/${runId}/${tag}.webp`,
      expiresAt: new Date(Date.now() + (opts.expired ? -60_000 : 3_600_000)),
    });
  }

  function catInput(userId: number, analysisId: string) {
    return {
      userId,
      analysisId,
      name: '테스트냥',
      coatCode: 'CHEESE',
      attribute: 'SUN' as const,
      earCut: 'UNKNOWN' as const,
      note: null,
      lat: 37.55,
      lng: 126.92,
      regionName: '마포구 연남동',
      isEmergency: false,
      issueCatalogNo: (tx: Tx) => users.nextCatalogNo(tx, userId),
      computeIsRare: () => false,
    };
  }

  beforeAll(async () => {
    prisma = new PrismaService({ get: () => readDatabaseUrl() } as never);
    cats = new CatsRepository(prisma);
    analyses = new CatAnalysesRepository(prisma);
    users = new UsersService(new UsersRepository(prisma), {} as never);
    await cleanup();
  }, 60_000);

  afterAll(async () => {
    await cleanup();
    const left = await prisma.db.orm.public.User.where({ provider: PROVIDER }).all();
    console.log(`[정리] 남은 itest 사용자: ${left.length}명`);
    await prisma.db.close();
  }, 60_000);

  it('도감 번호: 같은 사람이 10장을 동시에 등록해도 번호가 겹치지 않는다', async () => {
    const user = await createUser(0);
    const list = await Promise.all(
      Array.from({ length: 10 }, (_, i) => createAnalysis(user.id, `cat${i}`)),
    );
    const results = await Promise.allSettled(
      list.map((a) => cats.createCatFromAnalysis(catInput(user.id, a.id))),
    );
    const failed = results.filter((r) => r.status === 'rejected');
    console.log(
      `[도감 번호] 성공 ${results.length - failed.length} · 실패 ${failed.length}`,
      failed.map((f) => String((f as PromiseRejectedResult).reason).slice(0, 120)),
    );
    expect(failed).toHaveLength(0);
    const nos = results
      .map((r) => (r as PromiseFulfilledResult<{ catalogNo: number }>).value.catalogNo)
      .sort((a, b) => a - b);
    expect(nos).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const after = await prisma.db.orm.public.User.where({ id: user.id }).first();
    expect(after?.nextCatalogNo).toBe(11);
  }, 60_000);

  it('비교: 바꾸기 전 방식(읽고 쓰기)은 동시 실행 때 번호가 겹칠 수 있다', async () => {
    const user = await createUser(1);
    const issued = await Promise.all(
      Array.from({ length: 10 }, () =>
        prisma.db.transaction(async (tx) => {
          const u = await tx.orm.public.User.where({ id: user.id }).first();
          const no = u!.nextCatalogNo;
          await tx.orm.public.User.where({ id: user.id }).update({ nextCatalogNo: no + 1 });
          return no;
        }),
      ),
    );
    const after = await prisma.db.orm.public.User.where({ id: user.id }).first();
    console.log(
      `[비교 · 옛 방식] 받은 번호 ${JSON.stringify(issued.sort((a, b) => a - b))}, ` +
        `중복 제거 ${new Set(issued).size}개, 최종 next_catalog_no ${after?.nextCatalogNo}`,
    );
  }, 60_000);

  it('안부 수: 10명이 동시에 챙기면 10, 동시에 해제하면 0이 된다', async () => {
    const author = await createUser(2);
    const a = await createAnalysis(author.id, 'care');
    const cat = await cats.createCatFromAnalysis(catInput(author.id, a.id));
    const users = await Promise.all(Array.from({ length: 10 }, (_, i) => createUser(10 + i)));

    await Promise.all(users.map((u) => cats.addCare(u.id, cat.id)));
    const afterAdd = await prisma.db.orm.public.Cat.where({ id: cat.id }).first();
    const careRows = await prisma.db.orm.public.CatCare.where({ catId: cat.id }).all();
    console.log(`[안부 수] 동시 추가 후 care_count ${afterAdd?.careCount}, 행 ${careRows.length}`);
    expect(afterAdd?.careCount).toBe(10);
    expect(careRows).toHaveLength(10);

    await Promise.all(users.map((u) => cats.removeCare(u.id, cat.id)));
    const afterRemove = await prisma.db.orm.public.Cat.where({ id: cat.id }).first();
    console.log(`[안부 수] 동시 해제 후 care_count ${afterRemove?.careCount}`);
    expect(afterRemove?.careCount).toBe(0);
  }, 60_000);

  it('탈퇴 정리: removeAllByUser가 챙긴 카드마다 -1 한다', async () => {
    const author = await createUser(3);
    const [a1, a2] = await Promise.all([
      createAnalysis(author.id, 'rm1'),
      createAnalysis(author.id, 'rm2'),
    ]);
    const c1 = await cats.createCatFromAnalysis(catInput(author.id, a1.id));
    const c2 = await cats.createCatFromAnalysis(catInput(author.id, a2.id));
    const leaver = await createUser(30);
    const other = await createUser(31);
    await cats.addCare(leaver.id, c1.id);
    await cats.addCare(leaver.id, c2.id);
    await cats.addCare(other.id, c1.id);

    await prisma.db.transaction((tx) => cats.removeAllByUser(tx, leaver.id));
    const [r1, r2] = await Promise.all([
      prisma.db.orm.public.Cat.where({ id: c1.id }).first(),
      prisma.db.orm.public.Cat.where({ id: c2.id }).first(),
    ]);
    expect(r1?.careCount).toBe(1);
    expect(r2?.careCount).toBe(0);
  }, 60_000);

  it('중복 챙기기: 같은 사람이 같은 카드를 동시에 5번 챙겨도 모두 성공하고 수는 1이다', async () => {
    const author = await createUser(4);
    const a = await createAnalysis(author.id, 'dup');
    const cat = await cats.createCatFromAnalysis(catInput(author.id, a.id));
    const u = await createUser(40);
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => cats.addCare(u.id, cat.id)),
    );
    const after = await prisma.db.orm.public.Cat.where({ id: cat.id }).first();
    const rows = await prisma.db.orm.public.CatCare.where({ catId: cat.id }).all();
    console.log(
      '[중복 챙기기]',
      results.map((r) =>
        r.status === 'fulfilled' ? 'fulfilled' : `rejected: ${String(r.reason).slice(0, 160)}`,
      ),
      `care_count ${after?.careCount}, 행 ${rows.length}`,
    );
    expect(results.every((r) => r.status === 'fulfilled')).toBe(true);
    expect(after?.careCount).toBe(1);
    expect(rows).toHaveLength(1);
  }, 60_000);

  it('Cron ④: cats가 쓰는 이미지의 분석 작업은 남기고 나머지만 지운다', async () => {
    const author = await createUser(5);
    const used = await createAnalysis(author.id, 'cron-used', { expired: true });
    const free = await createAnalysis(author.id, 'cron-free', { expired: true });
    // 카드가 used와 같은 누끼 URL을 쓰는 상황 (used_at은 비어 있음)
    const keep = await createAnalysis(author.id, 'cron-card');
    const card = await cats.createCatFromAnalysis(catInput(author.id, keep.id));
    await prisma.db.orm.public.Cat.where({ id: card.id }).update({
      cutoutImageUrl: used.cutoutImageUrl!,
    });

    const referenced = await analyses.findReferencedImageUrls([
      used.cutoutImageUrl!,
      free.cutoutImageUrl!,
    ]);
    expect([...referenced]).toEqual([used.cutoutImageUrl]);

    // 실제 스케줄러는 DB 전체의 만료 행을 다루므로, 조회만 테스트 행으로 좁혀서 실행해요.
    const scopedRepo = Object.create(analyses) as CatAnalysesRepository;
    scopedRepo.findExpiredUnused = async (now: Date) =>
      (await analyses.findExpiredUnused(now)).filter((r) => r.userId === author.id);
    const s3 = { deleteObjects: vi.fn(async () => undefined) } as unknown as S3StorageService;
    await new CatAnalysesScheduler(scopedRepo, s3).cleanupExpiredAnalyses();

    const [usedRow, freeRow] = await Promise.all([
      prisma.db.orm.public.CatAnalysis.where({ id: used.id }).first(),
      prisma.db.orm.public.CatAnalysis.where({ id: free.id }).first(),
    ]);
    console.log(
      `[Cron ④] 사용 중 행 남음: ${usedRow !== null}, 미사용 행 남음: ${freeRow !== null}`,
    );
    expect(usedRow).not.toBeNull();
    expect(freeRow).toBeNull();
  }, 60_000);
});
