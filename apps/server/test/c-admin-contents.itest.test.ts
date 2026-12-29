// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 콘텐츠(A6) 조회 · 밥자리 숨김 DB 통합 테스트 (공용 개발 DB, SSM 터널 필요)
// 📍 이 파일: apps/server/test/c-admin-contents.itest.test.ts
// 🔨 상태: 구현(2026-12-29) — 공용 개발 DB 통과
// 🔗 협력 및 연결 — admin/contents/contents.repository.ts, feeding-spots.repository.ts
// 📚 근거 — 03 §7.
// ══════════════════════════════════════════════════════════════
// 실행: apps/server에서 RUN_DB_ITEST=1 pnpm exec vitest run test/c-admin-contents.itest.test.ts
// RUN_DB_ITEST가 없으면 건너뛰어요. 트랜잭션 안에서 데이터를 넣고 항상 롤백해요(ID 번호는 건너뜀).
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AdminContentsRepository } from '../src/admin/contents/contents.repository.js';
import type { Tx } from '../src/common/transaction/transaction.types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { FeedingSpotsRepository } from '../src/feeding-spots/feeding-spots.repository.js';

const RUN = process.env.RUN_DB_ITEST === '1';
const PROVIDER = 'itest-c-a6';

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

describe.runIf(RUN)('C A6 콘텐츠 조회 (공용 개발 DB)', () => {
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 6);

  beforeAll(() => {
    prisma = new PrismaService({ get: () => readDatabaseUrl() } as never);
  });

  afterAll(async () => {
    await prisma.db.close();
  }, 60_000);

  it('상태 필터 · 검색 · 작성자 필터 · 상세 · 숨김이 실제 쿼리에서 맞다', async () => {
    const promise = prisma.db.transaction(async (tx: Tx) => {
      // 저장소가 넣은 데이터를 보도록 같은 tx를 쓰게 해요.
      const txPrisma = {
        db: { orm: tx.orm, transaction: (run: (inner: Tx) => unknown) => run(tx) },
      } as unknown as PrismaService;
      const contents = new AdminContentsRepository(txPrisma);
      const spots = new FeedingSpotsRepository(txPrisma);

      const nickname = `a6${runId}`;
      const user = await tx.orm.public.User.create({
        provider: PROVIDER,
        socialId: runId,
        nickname,
        role: 'GUARDIAN_BUTLER',
        status: 'ACTIVE',
      });
      const spotId = await spots.create(tx, {
        authorId: user.id,
        alias: `100%_${runId}`,
        memo: null,
        lat: 37.56,
        lng: 126.92,
        regionName: '마포구 연남동',
        address: '서울 마포구 연남동 1',
      });
      await spots.createImages(tx, spotId, [`private/spot/${user.id}/a.webp`]);

      const mine = { userId: user.id, page: 1 };
      const found = async (filter: Parameters<typeof contents.listSpots>[0]) =>
        (await contents.listSpots(filter)).totalCount;

      expect(await found(mine)).toBe(1);
      expect(await found({ ...mine, status: 'VISIBLE' })).toBe(1);
      expect(await found({ ...mine, status: 'HIDDEN' })).toBe(0);
      expect(await found({ ...mine, q: '%_' })).toBe(1);
      expect(await found({ ...mine, q: nickname.toUpperCase() })).toBe(1);
      expect(await found({ ...mine, q: '연남동' })).toBe(1);
      expect(await found({ ...mine, q: `none${runId}` })).toBe(0);

      expect(await spots.setHidden(tx, spotId, true, (await tx.orm.public.Admin.first())!.id)).toBe(
        true,
      );
      expect(await found({ ...mine, status: 'HIDDEN' })).toBe(1);
      const detail = await contents.findSpot(spotId);
      expect(detail?.hiddenByAdmin?.email).toBeTruthy();
      expect(detail?.images).toHaveLength(1);
      expect(detail?.sosRequests).toEqual([]);
      expect((await contents.lockContent(tx, 'feeding-spots', spotId))?.name).toBe(`100%_${runId}`);

      await tx.orm.public.User.where({ id: user.id }).updateAndCount({ status: 'SUSPENDED' });
      expect(await found({ ...mine, status: 'SUSPENDED_HIDDEN' })).toBe(1);
      expect(await found({ ...mine, status: 'HIDDEN' })).toBe(0);

      await spots.markDeleted(tx, spotId);
      expect(await found({ ...mine, status: 'DELETED' })).toBe(1);
      expect(await found({ ...mine, status: 'SUSPENDED_HIDDEN' })).toBe(0);
      expect(await spots.setHidden(tx, spotId, false, 1)).toBe(false);

      // 냥이 카드: 목록(작성자 include · OR 검색 · 상태 필터) · 상세 · 잠금
      await tx.orm.public.User.where({ id: user.id }).updateAndCount({ status: 'ACTIVE' });
      const cat = await tx.orm.public.Cat.create({
        authorId: user.id,
        catalogNo: 1,
        name: `cat${runId}`,
        coatCode: 'TABBY',
        attribute: 'SUN',
        earCut: 'NONE',
        lat: 37.56,
        lng: 126.92,
        regionName: '마포구 연남동',
        imageHash: 'a'.repeat(64),
        cutoutImageUrl: `private/itest/${runId}.png`,
      });
      const cats = async (filter: Parameters<typeof contents.listCats>[0]) =>
        (await contents.listCats(filter)).items.map((row) => row.id);

      for (const q of [`CAT${runId}`, nickname, '연남동']) {
        expect(await cats({ ...mine, q })).toEqual([cat.id]);
      }
      expect(await cats({ ...mine, q: `none${runId}` })).toEqual([]);
      expect(await cats({ ...mine, status: 'VISIBLE' })).toEqual([cat.id]);
      expect(await cats({ ...mine, status: 'HIDDEN' })).toEqual([]);

      const adminId = (await tx.orm.public.Admin.first())!.id;
      await tx.orm.public.Cat.where({ id: cat.id }).updateAndCount({
        isHiddenByAdmin: true,
        hiddenByAdminId: adminId,
        hiddenAt: new Date(),
      });
      expect(await cats({ ...mine, status: 'HIDDEN' })).toEqual([cat.id]);
      const catDetail = await contents.findCat(cat.id);
      expect(catDetail?.author?.nickname).toBe(nickname);
      expect(catDetail?.hiddenByAdmin?.email).toBeTruthy();
      expect((await contents.lockContent(tx, 'cats', cat.id))?.name).toBe(`cat${runId}`);

      await tx.orm.public.User.where({ id: user.id }).updateAndCount({ status: 'SUSPENDED' });
      expect(await contents.isAuthorSuspended(tx, user.id)).toBe(true);
      expect(await cats({ ...mine, status: 'SUSPENDED_HIDDEN' })).toEqual([cat.id]);
      expect(await cats({ ...mine, status: 'HIDDEN' })).toEqual([]);

      await tx.orm.public.Cat.where({ id: cat.id }).updateAndCount({ deletedAt: new Date() });
      expect(await cats(mine)).toEqual([]);
      throw new Rollback();
    });
    await expect(promise).rejects.toBeInstanceOf(Rollback);
  }, 60_000);
});
