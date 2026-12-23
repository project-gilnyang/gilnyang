// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 단위 테스트
// 📍 이 파일: apps/server/src/neighborhoods/neighborhood-search.service.test.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — neighborhood-search.service.ts (가짜 카카오 호출)
// 📚 근거 — 03 §6.12
// ══════════════════════════════════════════════════════════════

import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { KakaoLocalClient } from './kakao-local.client.js';
import { NeighborhoodSearchService } from './neighborhood-search.service.js';

const document = (bCode: string, dong: string, type = 'REGION') => ({
  address_type: type,
  x: 126.922,
  y: 37.5644,
  address: {
    b_code: bCode,
    address_name: `서울 마포구 ${dong}`,
    region_1depth_name: '서울',
    region_2depth_name: '마포구',
    region_3depth_name: dong,
  },
});

describe('NeighborhoodSearchService.search', () => {
  it('법정동만 남기고 같은 코드는 한 번만 담는다', async () => {
    const searchAddress = vi.fn().mockResolvedValue([
      document('1144012400', '연남동'),
      document('1144012400', '연남동'),
      document('', '역삼1동'), // 행정동만 있는 결과
      document('1144000000', ''), // 구 단위 결과
      document('1144099999', '동교동', 'ROAD'), // 도로 이름 결과
    ]);
    const service = new NeighborhoodSearchService({
      searchAddress,
    } as unknown as KakaoLocalClient);

    expect(await service.search('연남')).toEqual([
      {
        regionCode: '1144012400',
        regionName: '마포구 연남동',
        addressName: '서울 마포구 연남동',
        lat: 37.5644,
        lng: 126.922,
      },
    ]);
  });

  it('주소 검색은 건물 좌표가 아닌 동네 중심을 다시 조회해 담는다', async () => {
    const building = { ...document('1144012000', '서교동', 'ROAD_ADDR'), x: 126.9, y: 37.55 };
    const searchAddress = vi
      .fn()
      .mockResolvedValueOnce([building])
      .mockResolvedValueOnce([document('1144012000', '서교동')]);
    const service = new NeighborhoodSearchService({
      searchAddress,
    } as unknown as KakaoLocalClient);

    const [item] = await service.search('월드컵북로 21');

    expect(searchAddress).toHaveBeenLastCalledWith('서울 마포구 서교동');
    expect(item).toMatchObject({ regionName: '마포구 서교동', lat: 37.5644, lng: 126.922 });
  });

  it('동네 중심을 못 찾으면 건물 좌표를 쓰지 않고 뺀다', async () => {
    const searchAddress = vi
      .fn()
      .mockResolvedValueOnce([document('1144012000', '서교동', 'ROAD_ADDR')])
      .mockResolvedValueOnce([]);
    const service = new NeighborhoodSearchService({
      searchAddress,
    } as unknown as KakaoLocalClient);

    expect(await service.search('월드컵북로 21')).toEqual([]);
  });
});

describe('NeighborhoodSearchService.verifyRegion', () => {
  const setup = (searchAddress = vi.fn()) => ({
    searchAddress,
    service: new NeighborhoodSearchService({ searchAddress } as unknown as KakaoLocalClient),
  });

  it('코드가 같은 동네를 카카오 값으로 돌려준다', async () => {
    const { service, searchAddress } = setup(
      vi
        .fn()
        .mockResolvedValue([document('2611010400', '중앙동1가'), document('1144012400', '연남동')]),
    );

    await expect(service.verifyRegion('1144012400', ' 마포구 연남동 ')).resolves.toEqual({
      regionCode: '1144012400',
      regionName: '마포구 연남동',
      lat: 37.5644,
      lng: 126.922,
    });
    expect(searchAddress).toHaveBeenCalledWith('마포구 연남동');
  });

  it('코드가 맞는 동네가 없으면 null', async () => {
    const { service } = setup(vi.fn().mockResolvedValue([document('1144012400', '연남동')]));

    await expect(service.verifyRegion('1144099999', '마포구 연남동')).resolves.toBeNull();
  });

  it('이름이 비어 있으면 카카오를 부르지 않고 null', async () => {
    const { service, searchAddress } = setup();

    await expect(service.verifyRegion('1144012400', '  ')).resolves.toBeNull();
    expect(searchAddress).not.toHaveBeenCalled();
  });

  it('카카오 장애는 그대로 던진다', async () => {
    const { service } = setup(vi.fn().mockRejectedValue(new ServiceUnavailableException()));

    await expect(service.verifyRegion('1144012400', '마포구 연남동')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
