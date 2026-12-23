// ══════════════════════════════════════════════════════════════
// 👤 담당: C — SpotCoreService 단위 테스트 (canView · changeFeedCount)
// 📍 이 파일: apps/server/src/feeding-spots/spot-core.service.test.ts
// 🔨 상태: 구현(2026-12-22) — 가짜 저장소로 서비스 판단만 확인. 삭제·숨김·작성자 상태·3km SQL은 통합 테스트(test/c-feeding-spots.itest.test.ts)에서 확인한다.
// 📚 근거 — 03 §6.4 · §6.10.
// ══════════════════════════════════════════════════════════════

import { describe, expect, it, vi } from 'vitest';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { FeedingSpotsRepository } from './feeding-spots.repository.js';
import type { SpotForView } from './feeding-spots.types.js';
import { SpotCoreService } from './spot-core.service.js';

const VIEWER: RequestUser = { id: 7, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };

function createSpot(overrides: Partial<SpotForView> = {}): SpotForView {
  return {
    id: 1,
    authorId: 2,
    lat: 37.56,
    lng: 126.92,
    isHiddenByAdmin: false,
    deletedAt: null,
    ...overrides,
  };
}

function createService(within = true) {
  const repository = {
    isVisibleToNeighbor: vi.fn().mockResolvedValue(within),
    updateFeedCount: vi.fn().mockResolvedValue(undefined),
  };
  const service = new SpotCoreService(repository as unknown as FeedingSpotsRepository);
  return { service, repository };
}

describe('SpotCoreService.canView', () => {
  it('작성자 본인은 삭제 · 숨김이어도 볼 수 있다', async () => {
    const { service, repository } = createService(false);
    const spot = createSpot({ authorId: VIEWER.id, isHiddenByAdmin: true, deletedAt: new Date() });

    await expect(service.canView(VIEWER, spot)).resolves.toBe(true);
    expect(repository.isVisibleToNeighbor).not.toHaveBeenCalled();
  });

  it.each([true, false])('남의 밥자리는 저장소 조회 결과(%s)를 따른다', async (within) => {
    const { service, repository } = createService(within);
    const spot = createSpot();

    await expect(service.canView(VIEWER, spot)).resolves.toBe(within);
    expect(repository.isVisibleToNeighbor).toHaveBeenCalledWith(VIEWER.id, spot.id);
  });
});

describe('SpotCoreService.changeFeedCount', () => {
  it.each([1, -1] as const)('받은 tx로 %i을 반영한다', async (delta) => {
    const { service, repository } = createService();
    const tx = {} as Tx;

    await service.changeFeedCount(tx, 3, delta);

    expect(repository.updateFeedCount).toHaveBeenCalledWith(tx, 3, delta);
  });
});
