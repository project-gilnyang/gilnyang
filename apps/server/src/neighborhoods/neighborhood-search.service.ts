// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 동네 검색 결과 정리
// 📍 이 파일: apps/server/src/neighborhoods/neighborhood-search.service.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — neighborhoods.controller.ts가 사용, kakao-local.client.ts를 호출.
// 📚 근거 — 03 §6.12 (법정동 기준: 사용자 결정, 정책 미개정)
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';

import { KakaoLocalClient } from './kakao-local.client.js';

export interface NeighborhoodSearchItem {
  regionCode: string;
  regionName: string;
  addressName: string;
  lat: number;
  lng: number;
}

@Injectable()
export class NeighborhoodSearchService {
  constructor(private readonly kakao: KakaoLocalClient) {}

  async search(query: string): Promise<NeighborhoodSearchItem[]> {
    const documents = await this.kakao.searchAddress(query);
    const regions = new Map<string, NeighborhoodSearchItem>();

    for (const { address_type, address, x, y } of documents) {
      // 동네 이름 결과만, 법정동 코드와 동 이름이 있는 것만 쓴다.
      if (address_type !== 'REGION' || !address?.b_code || !address.region_3depth_name) continue;

      regions.set(address.b_code, {
        regionCode: address.b_code,
        regionName: `${address.region_2depth_name} ${address.region_3depth_name}`.trim(),
        addressName: address.address_name,
        lat: y,
        lng: x,
      });
    }

    return [...regions.values()];
  }
}
