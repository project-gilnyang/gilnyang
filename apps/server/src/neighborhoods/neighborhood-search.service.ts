// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 동네 검색 결과 정리
// 📍 이 파일: apps/server/src/neighborhoods/neighborhood-search.service.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — neighborhoods.controller.ts가 사용, kakao-local.client.ts를 호출.
// 📚 근거 — 03 §6.12 (법정동 기준: 사용자 결정, 정책 미개정)
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';

import { type KakaoAddressDocument, KakaoLocalClient } from './kakao-local.client.js';

export interface NeighborhoodSearchItem {
  regionCode: string;
  regionName: string;
  addressName: string;
  lat: number;
  lng: number;
}

/** 주소 검색에서 동네 중심을 다시 조회하는 최대 개수 (카카오 호출 수 제한) */
const MAX_CENTER_LOOKUPS = 5;

@Injectable()
export class NeighborhoodSearchService {
  constructor(private readonly kakao: KakaoLocalClient) {}

  async search(query: string): Promise<NeighborhoodSearchItem[]> {
    const documents = await this.kakao.searchAddress(query);
    const regions = new Map<string, NeighborhoodSearchItem>();
    // 주소(도로명 · 지번) 결과의 법정동: 코드 → 다시 조회할 동 이름
    const fromAddress = new Map<string, string>();

    for (const document of documents) {
      const { address } = document;
      if (!address?.b_code || !address.region_3depth_name) continue;

      if (document.address_type === 'REGION') {
        regions.set(address.b_code, toItem(document, address));
      } else if (document.address_type !== 'ROAD') {
        const { region_1depth_name, region_2depth_name, region_3depth_name } = address;
        fromAddress.set(
          address.b_code,
          [region_1depth_name, region_2depth_name, region_3depth_name].filter(Boolean).join(' '),
        );
      }
    }

    // 주소 결과의 좌표는 그 건물 위치라 쓰지 않고, 동네 이름으로 다시 조회해 동네 중심만 담는다.
    const found = await Promise.all(
      [...fromAddress]
        .filter(([code]) => !regions.has(code))
        .slice(0, MAX_CENTER_LOOKUPS)
        .map(([code, name]) => this.findRegion(code, name)),
    );
    for (const item of found) {
      if (item) regions.set(item.regionCode, item);
    }

    return [...regions.values()];
  }

  private async findRegion(code: string, name: string): Promise<NeighborhoodSearchItem | null> {
    for (const document of await this.kakao.searchAddress(name)) {
      if (document.address_type === 'REGION' && document.address?.b_code === code) {
        return toItem(document, document.address);
      }
    }
    return null;
  }
}

function toItem(
  { x, y }: KakaoAddressDocument,
  address: NonNullable<KakaoAddressDocument['address']>,
): NeighborhoodSearchItem {
  return {
    regionCode: address.b_code,
    regionName: `${address.region_2depth_name} ${address.region_3depth_name}`.trim(),
    addressName: address.address_name,
    lat: y,
    lng: x,
  };
}
