// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 단위 테스트
// 📍 이 파일: apps/server/src/neighborhoods/neighborhoods.service.test.ts
// 🔨 상태: setInitial · findGuardianIdsWithin 검증(가짜 저장소). 실제 DB는 test/c-neighborhoods.itest.test.ts.
// 📚 근거 — 03 §6.13.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { NeighborhoodRepository } from './neighborhoods.repository.js';
import { NeighborhoodService, type InitialRegion } from './neighborhoods.service.js';

const tx = {} as Tx;
const region = (slot: InitialRegion['slot'], regionCode: string) => ({
  slot,
  regionCode,
  regionName: '태평로1가',
  lat: 37.5663,
  lng: 126.9779,
});

function setup(exists = false) {
  const repository = {
    existsByUser: vi.fn().mockResolvedValue(exists),
    create: vi.fn(),
  };
  const service = new NeighborhoodService(repository as unknown as NeighborhoodRepository);
  return { service, repository };
}

describe('NeighborhoodService.setInitial', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-22T15:30:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('2곳을 같은 tx로 저장하고 14일 잠근다', async () => {
    const { service, repository } = setup();

    await service.setInitial(tx, 7, [region(1, 'A'), region(2, 'B')]);

    expect(repository.create).toHaveBeenCalledTimes(2);
    expect(repository.create).toHaveBeenCalledWith(tx, {
      userId: 7,
      ...region(1, 'A'),
      lockedUntil: new Date('2027-01-05T15:30:00Z'),
    });
  });

  it('이미 동네가 있으면 저장하지 않는다', async () => {
    const { service, repository } = setup(true);

    await expect(service.setInitial(tx, 7, [region(1, 'A')])).rejects.toThrow('이미');
    expect(repository.create).not.toHaveBeenCalled();
  });

  it.each([
    ['0곳', []],
    ['3곳', [region(1, 'A'), region(2, 'B'), region(2, 'C')]],
    ['같은 칸', [region(1, 'A'), region(1, 'B')]],
    ['같은 동네', [region(1, 'A'), region(2, 'A')]],
    ['없는 칸', [{ ...region(1, 'A'), slot: 3 as InitialRegion['slot'] }]],
  ])('%s은 거절한다', async (_name, regions) => {
    const { service, repository } = setup();

    await expect(service.setInitial(tx, 7, regions)).rejects.toThrow('1~2곳');
    expect(repository.create).not.toHaveBeenCalled();
  });
});

describe('NeighborhoodService.findGuardianIdsWithin', () => {
  function setupFind() {
    const repository = { findGuardianIdsWithin: vi.fn().mockResolvedValue([11, 22]) };
    const service = new NeighborhoodService(repository as unknown as NeighborhoodRepository);
    return { service, repository };
  }

  it('km를 미터로 바꾸고 제외할 사람을 넘긴다', async () => {
    const { service, repository } = setupFind();

    const ids = await service.findGuardianIdsWithin(37.55, 126.92, 3, { excludeUserId: 7 });

    expect(ids).toEqual([11, 22]);
    expect(repository.findGuardianIdsWithin).toHaveBeenCalledWith(37.55, 126.92, 3000, 7);
  });

  it('거리와 제외 대상을 생략하면 3km, 제외 없음', async () => {
    const { service, repository } = setupFind();

    await service.findGuardianIdsWithin(37.55, 126.92);

    expect(repository.findGuardianIdsWithin).toHaveBeenCalledWith(37.55, 126.92, 3000, undefined);
  });
});

describe('NeighborhoodService.isWithinActivityRange', () => {
  it('3km(m 단위)로 저장소에 묻고 결과를 그대로 돌려준다', async () => {
    const repository = { existsWithin: vi.fn().mockResolvedValue(true) };
    const service = new NeighborhoodService(repository as unknown as NeighborhoodRepository);

    await expect(service.isWithinActivityRange(7, 37.56, 126.92)).resolves.toBe(true);
    expect(repository.existsWithin).toHaveBeenCalledWith(7, 37.56, 126.92, 3000);
  });
});
