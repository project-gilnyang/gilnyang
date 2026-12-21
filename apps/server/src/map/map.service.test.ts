// ══════════════════════════════════════════════════════════════
// 👤 담당: C — MapService 단위 테스트 (GET /map/pins)
// 📍 이 파일: apps/server/src/map/map.service.test.ts
// 🔨 상태: 구현(2026-12-21) — 가짜 리포지토리로 서비스 로직만 확인. 실제 DB 쿼리는 확인하지 않는다.
// ══════════════════════════════════════════════════════════════

import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { blurCatLocation, expandBoundsToCells } from '../cats/cat-location.js';
import { PUBLIC_CAT_FILTER } from '../cats/cats.repository.js';
import type { CatsService } from '../cats/cats.service.js';
import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { GetMapPinsQueryDto } from './dto/get-map-pins.dto.js';
import type { CatPinRow, MapRepository } from './map.repository.js';
import { MapService } from './map.service.js';

const USER: RequestUser = { id: 7, role: 'BUTLER', status: 'ACTIVE' };

/** 서울 한가운데의 올바른 화면 범위. 테스트마다 필요한 값만 덮어쓴다. */
function createQuery(overrides: Partial<GetMapPinsQueryDto> = {}): GetMapPinsQueryDto {
  return {
    swLat: 37.55,
    swLng: 126.91,
    neLat: 37.57,
    neLng: 126.93,
    ...overrides,
  };
}

/** id가 1부터 count까지인 핀 행을 만든다. */
function createRows(count: number): CatPinRow[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    lat: 37.56,
    lng: 126.92,
  }));
}

function createService(rows: CatPinRow[], caredIds: number[] = []) {
  const repository = {
    findCatPins: vi.fn().mockResolvedValue(rows),
    findCaredCatIds: vi.fn().mockResolvedValue(caredIds),
  };
  const catsService = { publicFilter: vi.fn(() => PUBLIC_CAT_FILTER) };
  const service = new MapService(
    repository as unknown as MapRepository,
    catsService as unknown as CatsService,
  );
  return { service, repository, catsService };
}

describe('MapService.getPins', () => {
  describe('범위 검사', () => {
    it.each([
      ['위도가 같음', { swLat: 37.57, neLat: 37.57 }],
      ['위도가 뒤집힘', { swLat: 37.58, neLat: 37.57 }],
      ['경도가 같음', { swLng: 126.93, neLng: 126.93 }],
      ['경도가 뒤집힘(날짜 변경선)', { swLng: 179, neLng: -179 }],
    ])('남서 < 북동이 아니면 400 (%s)', async (_label, overrides) => {
      const { service, repository } = createService([]);

      await expect(service.getPins(USER, createQuery(overrides))).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(repository.findCatPins).not.toHaveBeenCalled();
    });
  });

  describe('300개 상한과 truncated', () => {
    it('301개가 오면 300개로 자르고 truncated=true', async () => {
      const { service } = createService(createRows(301));

      const result = await service.getPins(USER, createQuery());

      expect(result.pins).toHaveLength(300);
      expect(result.truncated).toBe(true);
      // 301번째(잘린 것)는 응답에 없어야 한다.
      expect(result.pins.some((p) => p.catId === 301)).toBe(false);
    });

    it('300개 이하이면 그대로 주고 truncated=false', async () => {
      const { service } = createService(createRows(300));

      const result = await service.getPins(USER, createQuery());

      expect(result.pins).toHaveLength(300);
      expect(result.truncated).toBe(false);
    });

    it('0개이면 빈 배열과 truncated=false', async () => {
      const { service, repository } = createService([]);

      const result = await service.getPins(USER, createQuery());

      expect(result).toEqual({ pins: [], truncated: false });
      expect(repository.findCaredCatIds).not.toHaveBeenCalled();
    });

    it('리포지토리에는 301개를 요청하고 B의 publicFilter 값을 넘긴다', async () => {
      const { service, repository, catsService } = createService([]);
      const query = createQuery();

      await service.getPins(USER, query);

      expect(catsService.publicFilter).toHaveBeenCalledTimes(1);
      expect(repository.findCatPins).toHaveBeenCalledWith({
        bounds: expandBoundsToCells(query),
        filter: PUBLIC_CAT_FILTER,
        caredByUserId: null,
        limit: 301,
      });
    });
  });

  describe('위치 흐리기', () => {
    it('핀에는 실제 좌표 대신 흐린 좌표를 담는다', async () => {
      const [row] = createRows(1) as [CatPinRow];
      const { service } = createService([row]);

      const { pins } = await service.getPins(USER, createQuery());

      expect(pins[0]).toMatchObject(blurCatLocation(row));
      expect(pins[0]?.lat).not.toBe(row.lat);
      expect(pins[0]?.lng).not.toBe(row.lng);
    });

    it('흐린 좌표가 화면 밖이면 핀을 주지 않는다', async () => {
      const [row] = createRows(1) as [CatPinRow];
      const { service } = createService([row]);
      const pin = blurCatLocation(row);

      // 실제 위치는 화면 밖이라도, 화면 안에 있는지는 흐린 좌표로만 판단한다.
      const around = (point: { lat: number; lng: number }) =>
        createQuery({
          swLat: point.lat - 0.0001,
          neLat: point.lat + 0.0001,
          swLng: point.lng - 0.0001,
          neLng: point.lng + 0.0001,
        });

      expect((await service.getPins(USER, around(row))).pins).toHaveLength(0);
      expect((await service.getPins(USER, around(pin))).pins).toHaveLength(1);
    });
  });

  describe('isCared', () => {
    it('비로그인이면 전부 false이고 챙김 조회를 하지 않는다', async () => {
      const { service, repository } = createService(createRows(2), [1]);

      const result = await service.getPins(undefined, createQuery());

      expect(result.pins.map((p) => p.isCared)).toEqual([false, false]);
      expect(repository.findCaredCatIds).not.toHaveBeenCalled();
    });

    it('로그인하면 내가 챙기는 고양이만 true', async () => {
      const { service, repository } = createService(createRows(3), [2]);

      const result = await service.getPins(USER, createQuery());

      expect(result.pins).toEqual([
        expect.objectContaining({ catId: 1, isCared: false }),
        expect.objectContaining({ catId: 2, isCared: true }),
        expect.objectContaining({ catId: 3, isCared: false }),
      ]);
      // 잘리기 전이 아니라 응답에 담기는 고양이 ID로만 조회한다.
      expect(repository.findCaredCatIds).toHaveBeenCalledWith(USER.id, [1, 2, 3]);
    });

    it('잘려 나간 301번째 고양이는 챙김 조회 대상에도 넣지 않는다', async () => {
      const { service, repository } = createService(createRows(301));

      await service.getPins(USER, createQuery());

      const [, ids] = repository.findCaredCatIds.mock.calls[0] as [number, number[]];
      expect(ids).toHaveLength(300);
      expect(ids).not.toContain(301);
    });
  });

  describe('caredOnly', () => {
    it('로그인 + caredOnly=true면 내 ID로 필터하고 전부 isCared=true, 추가 조회는 없다', async () => {
      const { service, repository } = createService(createRows(2));

      const result = await service.getPins(USER, createQuery({ caredOnly: true }));

      expect(repository.findCatPins).toHaveBeenCalledWith(
        expect.objectContaining({ caredByUserId: USER.id }),
      );
      expect(result.pins.map((p) => p.isCared)).toEqual([true, true]);
      expect(repository.findCaredCatIds).not.toHaveBeenCalled();
    });

    it('비로그인 + caredOnly=true면 무시하고 전체 핀을 준다', async () => {
      const { service, repository } = createService(createRows(2));

      const result = await service.getPins(undefined, createQuery({ caredOnly: true }));

      expect(repository.findCatPins).toHaveBeenCalledWith(
        expect.objectContaining({ caredByUserId: null }),
      );
      expect(result.pins).toHaveLength(2);
      expect(result.pins.map((p) => p.isCared)).toEqual([false, false]);
    });

    it('caredOnly=false이거나 없으면 필터하지 않는다', async () => {
      const { service, repository } = createService([]);

      await service.getPins(USER, createQuery({ caredOnly: false }));
      await service.getPins(USER, createQuery());

      for (const [params] of repository.findCatPins.mock.calls) {
        expect(params).toEqual(expect.objectContaining({ caredByUserId: null }));
      }
    });
  });
});
