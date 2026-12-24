// ══════════════════════════════════════════════════════════════
// 👤 담당: C — SpotDetailService 단위 테스트 (GET /feeding-spots/:spotId)
// 📍 이 파일: apps/server/src/feeding-spots/spot-detail.service.test.ts
// 🔨 상태: 구현(2026-12-24) — 가짜 저장소 · canView · SOS view. 3km 조건(SQL)은 확인하지 않는다.
// 📚 근거 — 03 §3.2 · §6.4 · §6.9.
// ══════════════════════════════════════════════════════════════

import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { SosService } from '../feeding-sos/feeding-sos.service.js';
import type { ImageUrlService } from '../uploads/image-url.service.js';
import type { FeedingSpotsRepository } from './feeding-spots.repository.js';
import type { SpotRow } from './feeding-spots.types.js';
import type { SpotCoreService } from './spot-core.service.js';
import { SpotDetailService } from './spot-detail.service.js';

const AUTHOR: RequestUser = { id: 1, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
const NEIGHBOR: RequestUser = { id: 2, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
const SPOT: SpotRow = {
  id: 12,
  authorId: AUTHOR.id,
  alias: '놀이터 뒤',
  memo: null,
  lat: 37.56,
  lng: 126.92,
  regionName: '마포구 연남동',
  address: '서울 마포구 연남동 1-1',
  totalFeedCount: 3,
  createdAt: new Date('2026-10-20T00:00:00Z'),
  isHiddenByAdmin: false,
  deletedAt: null,
};

function createService(spot: SpotRow | null, visible = true) {
  const repository = {
    findById: vi.fn().mockResolvedValue(spot),
    findNickname: vi.fn().mockResolvedValue('연남_대장집사'),
    findImageKeys: vi.fn().mockResolvedValue(['private/a.webp', 'private/b.webp']),
  };
  const spotCore = { canView: vi.fn().mockResolvedValue(visible) };
  const sosService = {
    getSpotSosView: vi.fn().mockResolvedValue({ view: 'NEIGHBOR_NO_SOS', sos: null }),
  };
  const imageUrls = { sign: vi.fn((key: string) => Promise.resolve(`signed:${key}`)) };
  const service = new SpotDetailService(
    repository as unknown as FeedingSpotsRepository,
    spotCore as unknown as SpotCoreService,
    sosService as unknown as SosService,
    imageUrls as unknown as ImageUrlService,
  );
  return { service, repository, spotCore, sosService, imageUrls };
}

describe('SpotDetailService.getDetail', () => {
  it('작성자에게는 상세 주소와 서명 URL을 순서대로 준다', async () => {
    const { service } = createService(SPOT);

    const result = await service.getDetail(AUTHOR, SPOT.id);

    expect(result.isMine).toBe(true);
    expect(result.address).toBe(SPOT.address);
    expect(result.authorNickname).toBe('연남_대장집사');
    expect(result.createdAt).toBe('2026-10-20T09:00:00+09:00');
    expect(result.photos).toEqual(['signed:private/a.webp', 'signed:private/b.webp']);
  });

  it('이웃 응답에는 address 칸이 아예 없고 view는 D의 값을 그대로 준다', async () => {
    const { service } = createService(SPOT);

    const result = await service.getDetail(NEIGHBOR, SPOT.id);

    expect(result.isMine).toBe(false);
    expect(result).not.toHaveProperty('address');
    expect(result.view).toBe('NEIGHBOR_NO_SOS');
    expect([result.lat, result.lng]).toEqual([SPOT.lat, SPOT.lng]);
  });

  it('삭제한 내 밥자리는 SOS를 조회하지 않고 view가 null이다', async () => {
    const { service, sosService } = createService({ ...SPOT, deletedAt: new Date() });

    const result = await service.getDetail(AUTHOR, SPOT.id);

    expect(result.isDeleted).toBe(true);
    expect(result.view).toBeNull();
    expect(result.sos).toBeNull();
    expect(sosService.getSpotSosView).not.toHaveBeenCalled();
  });

  it('볼 수 없는 밥자리는 404이고 사진에 서명하지 않는다', async () => {
    const { service, imageUrls } = createService(SPOT, false);

    await expect(service.getDetail(NEIGHBOR, SPOT.id)).rejects.toThrow(NotFoundException);
    expect(imageUrls.sign).not.toHaveBeenCalled();
  });

  it('없는 밥자리는 404다', async () => {
    const { service, spotCore } = createService(null);

    await expect(service.getDetail(AUTHOR, 999)).rejects.toThrow(NotFoundException);
    expect(spotCore.canView).not.toHaveBeenCalled();
  });

  it.each([0, -1, 2_147_483_648])('범위를 벗어난 id %d는 조회 없이 404다', async (id) => {
    const { service, repository } = createService(SPOT);

    await expect(service.getDetail(AUTHOR, id)).rejects.toThrow(NotFoundException);
    expect(repository.findById).not.toHaveBeenCalled();
  });
});
