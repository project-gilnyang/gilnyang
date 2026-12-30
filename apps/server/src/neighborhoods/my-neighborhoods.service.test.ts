// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 단위 테스트
// 📍 이 파일: apps/server/src/neighborhoods/my-neighborhoods.service.test.ts
// 🔨 상태: 구현(2026-12-24). 가짜 저장소 · 가짜 verifyRegion. 실제 DB는 test/c-neighborhoods.itest.test.ts.
// 📚 근거 — 03 §6.11.
// ══════════════════════════════════════════════════════════════
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import { MyNeighborhoodsService } from './my-neighborhoods.service.js';
import type { NeighborhoodSearchService } from './neighborhood-search.service.js';
import type { NeighborhoodRepository } from './neighborhoods.repository.js';

const NOW = new Date('2026-12-24T03:00:00Z');
const IN_14_DAYS = new Date('2027-01-07T03:00:00Z');
const tx = {};
const dto = { regionCode: '1144012400', regionName: '연남동' };
const verified = { ...dto, regionName: '마포구 연남동', lat: 37.56, lng: 126.92 };

const row = (slot: number, regionCode = `old-${slot}`, lockedUntil = NOW) => ({
  slot,
  regionCode,
  regionName: '마포구 합정동',
  lat: 37.55,
  lng: 126.91,
  lockedUntil,
});

function setup(rows = [row(1)], { found = true, changed = true } = {}) {
  const repository = {
    findByUser: vi.fn().mockResolvedValue(rows),
    create: vi.fn(),
    changeIfUnlocked: vi.fn().mockResolvedValue(changed),
  };
  const transaction = vi.fn((run: (t: unknown) => Promise<void>) => run(tx));
  const search = { verifyRegion: vi.fn().mockResolvedValue(found ? verified : null) };
  const service = new MyNeighborhoodsService(
    { db: { transaction } } as unknown as PrismaService,
    repository as unknown as NeighborhoodRepository,
    search as unknown as NeighborhoodSearchService,
  );
  return { service, repository, transaction, search };
}

const code = (value: string) => ({ response: { code: value } });

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => vi.useRealTimers());

describe('MyNeighborhoodsService.list', () => {
  it('lockedUntil을 KST 문자열로 돌려준다', async () => {
    const { service } = setup([row(1, 'old-1', IN_14_DAYS)]);

    await expect(service.list(7)).resolves.toEqual({
      neighborhoods: [
        {
          slot: 1,
          regionCode: 'old-1',
          regionName: '마포구 합정동',
          lat: 37.55,
          lng: 126.91,
          lockedUntil: '2027-01-07T12:00:00+09:00',
        },
      ],
    });
  });
});

describe('MyNeighborhoodsService.add', () => {
  it('카카오로 확인한 값을 동네 2로 저장하고 14일 잠근다', async () => {
    const { service, repository } = setup();

    await service.add(7, dto);

    expect(repository.create).toHaveBeenCalledWith(tx, {
      userId: 7,
      slot: 2,
      ...verified,
      lockedUntil: IN_14_DAYS,
    });
  });

  it.each([
    ['동네가 없으면', []],
    ['이미 2곳이면', [row(1), row(2)]],
  ])('%s 추가할 수 없다', async (_name, rows) => {
    const { service, repository } = setup(rows);

    await expect(service.add(7, dto)).rejects.toMatchObject(code('NEIGHBORHOOD_NOT_ADDABLE'));
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('이미 가진 동네는 거절한다', async () => {
    const { service } = setup([row(1, dto.regionCode)]);

    await expect(service.add(7, dto)).rejects.toMatchObject(code('NEIGHBORHOOD_DUPLICATE'));
  });

  it('확인되지 않는 동네는 트랜잭션을 열지 않고 400', async () => {
    const { service, transaction } = setup([row(1)], { found: false });

    await expect(service.add(7, dto)).rejects.toThrow('다시 선택');
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each([
    ['user_neighborhoods_user_id_slot_key', 'NEIGHBORHOOD_NOT_ADDABLE'],
    ['user_neighborhoods_user_id_region_code_key', 'NEIGHBORHOOD_DUPLICATE'],
  ])('동시 요청의 %s 위반은 %s', async (constraint, expected) => {
    const { service, repository } = setup();
    repository.create.mockRejectedValue({ sqlState: '23505', constraint });

    await expect(service.add(7, dto)).rejects.toMatchObject(code(expected));
  });

  it('다른 DB 오류는 그대로 던진다', async () => {
    const { service, repository } = setup();
    repository.create.mockRejectedValue(new Error('db down'));

    await expect(service.add(7, dto)).rejects.toThrow('db down');
  });
});

describe('MyNeighborhoodsService.change', () => {
  it('잠금이 지난 칸(경계 포함)을 바꾸고 14일 잠근다', async () => {
    const { service, repository } = setup();

    await service.change(7, 1, dto);

    expect(repository.changeIfUnlocked).toHaveBeenCalledWith(tx, 7, 1, {
      ...verified,
      lockedUntil: IN_14_DAYS,
    });
  });

  it.each([0, 3])('칸 번호 %s은 400이고 카카오를 부르지 않는다', async (slot) => {
    const { service, search } = setup();

    await expect(service.change(7, slot, dto)).rejects.toThrow('1 또는 2');
    expect(search.verifyRegion).not.toHaveBeenCalled();
  });

  it('빈 칸은 404', async () => {
    const { service } = setup();

    await expect(service.change(7, 2, dto)).rejects.toMatchObject({ status: 404 });
  });

  it('14일 안이면 NEIGHBORHOOD_LOCKED', async () => {
    const { service, repository } = setup([row(1, 'old', new Date(NOW.getTime() + 1))]);

    await expect(service.change(7, 1, dto)).rejects.toMatchObject(code('NEIGHBORHOOD_LOCKED'));
    expect(repository.changeIfUnlocked).not.toHaveBeenCalled();
  });

  it.each([
    ['다른 칸', [row(1), row(2, dto.regionCode)]],
    ['같은 칸', [row(1, dto.regionCode)]],
  ])('%s에 있는 동네는 거절한다', async (_name, rows) => {
    const { service } = setup(rows);

    await expect(service.change(7, 1, dto)).rejects.toMatchObject(code('NEIGHBORHOOD_DUPLICATE'));
  });

  it('읽은 뒤 다른 요청이 먼저 바꿨으면 NEIGHBORHOOD_LOCKED', async () => {
    const { service } = setup([row(1)], { changed: false });

    await expect(service.change(7, 1, dto)).rejects.toMatchObject(code('NEIGHBORHOOD_LOCKED'));
  });
});
