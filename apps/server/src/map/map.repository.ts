// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 데이터 접근 계층 (지도 고양이 핀 · 목록 요약)
// 📍 이 파일: apps/server/src/map/map.repository.ts
// 🔨 상태: 구현(2026-12-21) — 핀 조회 · 목록 요약 조회. 목록 요약은 실 DB curl 확인(2026-12-21), 20마리 초과 · isRare · TNR 데이터는 미확인.
// 🔗 협력 및 연결 — map.service.ts, cats/cats.repository.ts(PublicCatFilter).
// 📚 근거 — 02 §5.7(공개 조건), 03 §6.2. (목록 요약은 정책 03 미반영, B와 합의)
// 화면 범위: sw = south west, ne = north east . 남서쪽, 북동쪽 모서리

import { Injectable } from '@nestjs/common';

import type { PublicCatFilter } from '../cats/cats.repository.js';
import { PrismaService } from '../database/prisma.service.js';

// 화면 범위: sw = south west, ne = north east . 남서쪽, 북동쪽 모서리
export interface MapBounds {
  swLat: number;
  swLng: number;
  neLat: number;
  neLng: number;
}

// 핀 한개의 정보: 고양이 번호, 위도, 경도
export interface CatPinRow {
  id: number;
  lat: number;
  lng: number;
}

@Injectable()
export class MapRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 화면 범위 안의 공개 고양이를 최근 등록순으로 조회한다.
   * 공개 조건(삭제·숨김·작성자 상태)은 B의 publicFilter 값을 그대로 쓴다.
   */
  async findCatPins(params: {
    bounds: MapBounds;
    filter: PublicCatFilter;
    caredByUserId: number | null; // 값이 있으면 이 사용자가 챙기는 고양이만 조회한다.
    limit: number;
  }): Promise<CatPinRow[]> {
    const { bounds, filter, caredByUserId, limit } = params;

    let query = this.prisma.db.orm.public.Cat.where((c) => c.lat.gte(bounds.swLat))
      .where((c) => c.lat.lte(bounds.neLat))
      .where((c) => c.lng.gte(bounds.swLng))
      .where((c) => c.lng.lte(bounds.neLng))
      .where((c) => c.deletedAt.isNull())
      .where({ isHiddenByAdmin: filter.isHiddenByAdmin })
      .where((c) => c.author.some((a) => a.status.in([...filter.authorStatuses])));

    if (caredByUserId !== null) {
      query = query.where((c) => c.cares.some((r) => r.userId.eq(caredByUserId)));
    }

    return query
      .orderBy((c) => c.id.desc())
      .limit(limit)
      .select('id', 'lat', 'lng')
      .all();
  }

  /** 주어진 고양이 중 사용자가 챙기는 것의 ID 목록(♡ 표시용) */
  async findCaredCatIds(userId: number, catIds: number[]): Promise<number[]> {
    if (catIds.length === 0) return []; // 빈 목록으로 .in([])을 부르지 않게 바로 끝낸다.
    const cares = await this.prisma.db.orm.public.CatCare.where({ userId })
      .where((c) => c.catId.in(catIds))
      .select('catId')
      .all();
    return cares.map((c) => c.catId);
  }

  /** 목록 시트용 요약. 입력한 ID 순서는 보장하지 않으므로 호출한 쪽이 다시 정렬한다. */
  async findCatSummaries(ids: number[]) {
    if (ids.length === 0) return [];
    return this.prisma.db.orm.public.Cat.where((c) => c.id.in(ids))
      .select('id', 'name', 'note', 'attribute', 'earCut', 'isRare', 'cutoutImageUrl', 'artBgUrl')
      .all();
  }
}
