import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import { CatsRepository } from './cats.repository.js';
import { MY_CATS_SORT } from './dto/get-cats-mine.dto.js';

interface FakeRow {
  id: number;
  authorId: number;
  deletedAt: Date | null;
  isHiddenByAdmin: boolean;
}

type Predicate = (row: FakeRow) => boolean;

/** findMyCats가 쓰는 조건 · 정렬 · 개수 제한만 메모리에서 흉내 낸다. 실제 SQL은 확인하지 않는다. */
function createRepository(rows: FakeRow[]) {
  const columns = {
    deletedAt: { isNull: (): Predicate => (row) => row.deletedAt === null },
    id: {
      gt:
        (value: number): Predicate =>
        (row) =>
          row.id > value,
      lt:
        (value: number): Predicate =>
        (row) =>
          row.id < value,
      asc: () => 1,
      desc: () => -1,
    },
  };
  const collection = (current: FakeRow[]) => ({
    where: (condition: Partial<FakeRow> | ((c: typeof columns) => Predicate)) =>
      collection(
        current.filter(
          typeof condition === 'function'
            ? condition(columns)
            : (row) =>
                Object.entries(condition).every(
                  ([key, value]) => row[key as keyof FakeRow] === value,
                ),
        ),
      ),
    orderBy: (order: (c: typeof columns) => number) =>
      collection([...current].sort((a, b) => (a.id - b.id) * order(columns))),
    limit: (count: number) => collection(current.slice(0, count)),
    all: vi.fn(async () => current),
    aggregate: vi.fn(async () => ({ count: current.length })),
  });
  return new CatsRepository({
    db: { orm: { public: { Cat: collection(rows) } } },
  } as unknown as PrismaService);
}

const cat = (id: number, overrides: Partial<FakeRow> = {}): FakeRow => ({
  id,
  authorId: 7,
  deletedAt: null,
  isHiddenByAdmin: false,
  ...overrides,
});

describe('CatsRepository.findMyCats', () => {
  const rows = [
    cat(1),
    cat(2, { authorId: 99 }),
    cat(3, { isHiddenByAdmin: true }),
    cat(4, { deletedAt: new Date('2026-12-20T00:00:00Z') }),
    cat(5),
  ];

  it('내 카드만 최신순으로 주고, 숨김은 남기고 삭제는 뺀다', async () => {
    const result = await createRepository(rows).findMyCats(7, {
      sort: MY_CATS_SORT.LATEST,
      limit: 20,
    });

    expect(result.items.map((item) => item.id)).toEqual([5, 3, 1]);
    expect(result.nextCursor).toBeNull();
    expect(result.totalCount).toBe(3);
  });

  it.each([
    [MY_CATS_SORT.LATEST, [5, 3], [1]],
    [MY_CATS_SORT.OLDEST, [1, 3], [5]],
  ])('%s: 다음 페이지로 빠짐없이 이어지고 전체 수는 그대로다', async (sort, first, second) => {
    const repository = createRepository(rows);
    const page1 = await repository.findMyCats(7, { sort, limit: 2 });
    expect(page1.items.map((item) => item.id)).toEqual(first);
    expect(page1.nextCursor).toBe(3);

    const page2 = await repository.findMyCats(7, { sort, limit: 2, cursor: 3 });
    expect(page2.items.map((item) => item.id)).toEqual(second);
    expect(page2.nextCursor).toBeNull();
    expect(page2.totalCount).toBe(3);
  });

  it('남은 개수가 limit과 딱 같으면 다음 페이지가 없다', async () => {
    const result = await createRepository(rows).findMyCats(7, {
      sort: MY_CATS_SORT.LATEST,
      limit: 3,
    });
    expect(result.nextCursor).toBeNull();
  });
});
