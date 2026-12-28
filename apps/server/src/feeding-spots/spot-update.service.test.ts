// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 단위 테스트
// 📍 이 파일: apps/server/src/feeding-spots/spot-update.service.test.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — spot-update.service.ts (DB · 카카오는 가짜)
// 📚 근거 — 03 §6.7
// ══════════════════════════════════════════════════════════════
import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { KakaoLocalClient } from '../neighborhoods/kakao-local.client.js';
import type { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import type { FeedingSpotsRepository } from './feeding-spots.repository.js';
import { SpotUpdateService } from './spot-update.service.js';

const USER: RequestUser = { id: 7, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
const OLD = { lat: 37.5, lng: 126.9 };
const MOVED = { lat: 37.51, lng: 126.91 };
const KEPT = 'private/spot/7/00000000-0000-0000-0000-000000000001.webp';
const DROPPED = 'private/spot/7/00000000-0000-0000-0000-000000000002.webp';
const ADDED = 'private/spot/7/00000000-0000-0000-0000-000000000003.webp';
const BASE = { alias: '새 이름', imageKeys: [KEPT] };

function setup({
  spot = { authorId: 7, deletedAt: null, ...OLD } as object | null,
  sosStatus = null as 'OPEN' | 'ACCEPTED' | null,
  inRange = true,
} = {}) {
  const tx = {} as Tx;
  const repository = {
    findById: vi.fn().mockResolvedValue(spot),
    lockById: vi.fn().mockResolvedValue({ authorId: 7, deletedAt: null }),
    lockActiveSosStatus: vi.fn().mockResolvedValue(sosStatus),
    update: vi.fn(),
    findImages: vi.fn().mockResolvedValue([
      { id: 1, key: KEPT },
      { id: 2, key: DROPPED },
    ]),
    createImage: vi.fn(),
    orderImage: vi.fn(),
    deleteImage: vi.fn(),
  };
  const neighborhoods = { isWithinActivityRange: vi.fn().mockResolvedValue(inRange) };
  const kakao = {
    coordToAddress: vi.fn().mockResolvedValue({
      address_name: '서울 마포구 연남동 1',
      region_2depth_name: '마포구',
      region_3depth_name: '연남동',
    }),
  };
  const service = new SpotUpdateService(
    {
      db: { transaction: (run: (t: Tx) => Promise<unknown>) => run(tx) },
    } as unknown as PrismaService,
    repository as unknown as FeedingSpotsRepository,
    neighborhoods as unknown as NeighborhoodService,
    kakao as unknown as KakaoLocalClient,
  );
  return { service, repository, neighborhoods, kakao, tx };
}

describe('SpotUpdateService.update', () => {
  it('위치를 보내지 않으면 별칭만 바꾸고 3km · 주소 · SOS를 보지 않는다', async () => {
    const { service, repository, neighborhoods, kakao, tx } = setup({ sosStatus: 'OPEN' });

    await service.update(USER, 5, BASE);

    expect(repository.update).toHaveBeenCalledWith(tx, 5, { alias: '새 이름' });
    expect(neighborhoods.isWithinActivityRange).not.toHaveBeenCalled();
    expect(kakao.coordToAddress).not.toHaveBeenCalled();
    expect(repository.lockActiveSosStatus).not.toHaveBeenCalled();
  });

  it('위치를 옮기면 좌표 · 동네 · 주소를 함께 저장하고 빈 메모는 지운다', async () => {
    const { service, repository, tx } = setup();

    await service.update(USER, 5, { ...BASE, ...MOVED, memo: '' });

    expect(repository.update).toHaveBeenCalledWith(tx, 5, {
      alias: '새 이름',
      memo: null,
      ...MOVED,
      regionName: '마포구 연남동',
      address: '서울 마포구 연남동 1',
    });
  });

  it.each(['OPEN', 'ACCEPTED'] as const)('%s SOS가 있으면 위치를 옮길 수 없다', async (status) => {
    const { service, repository } = setup({ sosStatus: status });

    await expect(service.update(USER, 5, { ...BASE, ...MOVED })).rejects.toMatchObject({
      response: { code: 'SPOT_LOCATION_LOCKED' },
    });
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('3km 밖이면 SPOT_OUT_OF_RANGE', async () => {
    const { service, repository } = setup({ inRange: false });

    await expect(service.update(USER, 5, { ...BASE, ...MOVED })).rejects.toMatchObject({
      response: { code: 'SPOT_OUT_OF_RANGE' },
    });
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('빠진 사진은 지우고, 남은 사진은 순서를 바꾸고, 새 사진은 추가한다', async () => {
    const { service, repository, tx } = setup();

    await service.update(USER, 5, { ...BASE, imageKeys: [ADDED, KEPT] });

    expect(repository.deleteImage.mock.calls).toEqual([[tx, 2]]);
    expect(repository.createImage).toHaveBeenCalledWith(tx, 5, ADDED, 1);
    expect(repository.orderImage).toHaveBeenCalledWith(tx, 1, 2);
  });

  it('남의 업로드 키는 400', async () => {
    const { service, repository } = setup();
    const other = 'private/spot/8/00000000-0000-0000-0000-000000000009.webp';

    await expect(service.update(USER, 5, { ...BASE, imageKeys: [other] })).rejects.toMatchObject({
      status: 400,
    });
    expect(repository.createImage).not.toHaveBeenCalled();
    expect(repository.deleteImage).not.toHaveBeenCalled();
  });

  it.each([
    ['없는 밥자리', null],
    ['남의 밥자리', { authorId: 8, deletedAt: null, ...OLD }],
    ['삭제한 밥자리', { authorId: 7, deletedAt: new Date(), ...OLD }],
  ])('%s는 404', async (_name, spot) => {
    const { service, repository } = setup({ spot });

    await expect(service.update(USER, 5, BASE)).rejects.toThrow(NotFoundException);
    expect(repository.update).not.toHaveBeenCalled();
  });
});
