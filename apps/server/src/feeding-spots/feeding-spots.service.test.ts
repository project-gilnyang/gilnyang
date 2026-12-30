// ══════════════════════════════════════════════════════════════
// 👤 담당: C — SpotService 단위 테스트 (GET /feeding-spots/nearby)
// 📍 이 파일: apps/server/src/feeding-spots/feeding-spots.service.test.ts
// 🔨 상태: 구현(2026-12-22) — 가짜 저장소로 범위 검증 · 300개 상한만 확인. 걸러지는 조건(SQL)은 확인하지 않는다.
// 📚 근거 — 03 §6.2 · §8.1.
// ══════════════════════════════════════════════════════════════

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { FeedingSpotsRepository } from './feeding-spots.repository.js';
import type { SpotDeleteService } from './spot-delete.service.js';
import { SpotService } from './feeding-spots.service.js';
import type { MapBounds } from './feeding-spots.types.js';

const VIEWER: RequestUser = { id: 7, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
const BOUNDS: MapBounds = { swLat: 37.55, swLng: 126.91, neLat: 37.57, neLng: 126.93 };

function createService(count: number) {
  const rows = Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    lat: 37.56,
    lng: 126.92,
    hasOpenSos: i === 0,
  }));
  const repository = { findVisibleInBounds: vi.fn().mockResolvedValue(rows) };
  const service = new SpotService(
    repository as unknown as FeedingSpotsRepository,
    {} as unknown as SpotDeleteService,
  );
  return { service, repository };
}

describe('SpotService.findVisibleNear', () => {
  it('상한보다 하나 더 조회해 300개까지는 truncated가 false다', async () => {
    const { service, repository } = createService(300);

    const result = await service.findVisibleNear(VIEWER, BOUNDS);

    expect(repository.findVisibleInBounds).toHaveBeenCalledWith(VIEWER.id, BOUNDS, 301);
    expect(result.pins).toHaveLength(300);
    expect(result.truncated).toBe(false);
  });

  it('열린 SOS 여부를 핀마다 그대로 전달한다', async () => {
    const { service } = createService(2);

    const result = await service.findVisibleNear(VIEWER, BOUNDS);

    expect(result.pins.map((pin) => pin.hasOpenSos)).toEqual([true, false]);
  });

  it('301개면 300개로 자르고 truncated가 true다', async () => {
    const { service } = createService(301);

    const result = await service.findVisibleNear(VIEWER, BOUNDS);

    expect(result.pins).toHaveLength(300);
    expect(result.truncated).toBe(true);
  });

  it.each([
    ['위도가 뒤집힌', { ...BOUNDS, swLat: 37.58 }],
    ['경도가 뒤집힌', { ...BOUNDS, swLng: 126.94 }],
  ])('%s 범위는 400이고 조회하지 않는다', async (_label, bounds) => {
    const { service, repository } = createService(0);

    await expect(service.findVisibleNear(VIEWER, bounds)).rejects.toThrow(BadRequestException);
    expect(repository.findVisibleInBounds).not.toHaveBeenCalled();
  });
});

describe('SpotService.setHidden', () => {
  const tx = {} as never;

  it('tx와 값을 그대로 repository에 넘긴다', async () => {
    const repository = { setHidden: vi.fn().mockResolvedValue(true) };
    const service = new SpotService(
      repository as unknown as FeedingSpotsRepository,
      {} as unknown as SpotDeleteService,
    );

    await expect(service.setHidden(tx, 5, true, 7)).resolves.toBeUndefined();
    expect(repository.setHidden).toHaveBeenCalledWith(tx, 5, true, 7);
  });

  it('없거나 삭제된 밥자리면 404다', async () => {
    const repository = { setHidden: vi.fn().mockResolvedValue(false) };
    const service = new SpotService(
      repository as unknown as FeedingSpotsRepository,
      {} as unknown as SpotDeleteService,
    );

    await expect(service.setHidden(tx, 999, false, 7)).rejects.toThrow(NotFoundException);
  });
});
