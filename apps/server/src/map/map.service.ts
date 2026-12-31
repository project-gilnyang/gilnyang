// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책
// 📍 이 파일: apps/server/src/map/map.service.ts
// 🔨 상태: 구현(2026-12-21) — GET /map/pins, GET /map/cats(목록 요약). 단위 테스트 있음 · 홈 지도 핀 표시 확인(2026-12-22). 밥자리 핀은 feeding-spots/nearby가 맡는다.
// 🔗 협력 및 연결 — map.controller.ts, map.repository.ts, cats/cats.service.ts(publicFilter), cats/cat-location.ts(위치 흐리기).
// 📚 근거 — 03 §6.2·§8.1. (/map/cats는 정책 03 미반영 — 사용자 결정: 화면 중심 거리순 · 최대 20마리, B와 합의)
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 고양이 핀 최대 300 + truncated; B publicFilter 사용. 밥자리 핀은 nearby API만.
// GET /api/v1/map/cats | 가드 M, oA | 하단 목록 시트용 요약. 화면 중심에서 가까운 순 최대 20마리, 거리는 흐린 좌표 기준(핀과 같은 후보 최신 300개).
// 이미지 URL은 DB의 공개 URL을 그대로 내린다(서명 불필요). 좌표는 응답에 넣지 않는다.
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SpotCoreService.canView(user, spot)` | 밥자리 열람 가능? (3km · 숨김 · 삭제 · 작성자 `ACTIVE`, 작성자 예외) | 없음 | D SOS
// `SpotService.findVisibleNear(user, bounds)` | 지도용 밥자리 목록 | 없음 | `GET /feeding-spots/nearby`
// `SpotService.setHidden(tx, spotId, hidden, adminId)` | 밥자리 운영자 숨김 | 없음 | C `A6`
// `SpotService.softDeleteAllByAuthor(tx, userId)` | 탈퇴자 밥자리 모두 삭제 (+ D 함수로 SOS 마감 · 오늘 기록 정리) | 없음 (SOS 알림은 D 함수) | A 탈퇴
// `SpotCoreService.changeFeedCount(tx, spotId, ±1)` | 누적 급식 수 (0 미만 방지) | 없음 | D 급식 기록 · SOS 완료 · 완료 취소
// `NeighborhoodService.setInitial(tx, userId, regions)` | 동네 1~2곳 + 14일 제한 | 없음 | D 승급 A · D `approve`
// `NeighborhoodService.findGuardianIdsWithin(lat, lng, km = 3, { excludeUserId })` | 반경 안 `ACTIVE` 수호집사 ID (PostGIS) | 없음 | B 응급 제보, D SOS
// `NeighborhoodService.removeAllByUser(tx, userId)` | 탈퇴자의 활동 동네 삭제 | 없음 | A 탈퇴

import { BadRequestException, Injectable } from '@nestjs/common';

import {
  blurCatLocation,
  expandBoundsToCells,
  isInBounds,
  type LatLng,
} from '../cats/cat-location.js';
import { CatsService } from '../cats/cats.service.js';
import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { GetMapCatsResponseDto } from './dto/get-map-cats.dto.js';
import type { GetMapPinsQueryDto, GetMapPinsResponseDto } from './dto/get-map-pins.dto.js';
import { MapRepository } from './map.repository.js';

const MAP_PIN_LIMIT = 300;
/** 하단 목록 시트에 보여 줄 최대 마릿수 (B와 합의, 정책 02 반영 예정) */
const MAP_CAT_LIST_LIMIT = 20;

/** 두 점 사이 거리의 제곱(비교 전용). 경도는 위도에 따라 줄어드는 만큼 보정한다. */
function distanceScore(point: LatLng, center: LatLng): number {
  const dLat = point.lat - center.lat;
  const dLng = (point.lng - center.lng) * Math.cos((center.lat * Math.PI) / 180);
  return dLat * dLat + dLng * dLng;
}

@Injectable()
export class MapService {
  constructor(
    private readonly repository: MapRepository,
    private readonly catsService: CatsService,
  ) {}

  async getPins(
    user: RequestUser | undefined,
    query: GetMapPinsQueryDto,
  ): Promise<GetMapPinsResponseDto> {
    this.assertValidBounds(query);

    const userId = user?.id ?? null;
    const caredOnly = query.caredOnly === true && userId !== null;

    const { visible, truncated } = await this.collectVisible(query, caredOnly ? userId : null);
    const visibleIds = visible.map((r) => r.id);

    let caredIds = new Set<number>();
    if (userId !== null && visibleIds.length > 0) {
      caredIds = caredOnly
        ? new Set(visibleIds)
        : new Set(await this.repository.findCaredCatIds(userId, visibleIds));
    }

    return {
      pins: visible.map((r) => ({
        catId: r.id,
        lat: r.lat,
        lng: r.lng,
        isCared: caredIds.has(r.id),
      })),
      truncated,
    };
  }

  /** 화면 안 고양이를 화면 중심에서 가까운 순으로 최대 20마리 요약한다. */
  async getCats(
    user: RequestUser | undefined,
    query: GetMapPinsQueryDto,
  ): Promise<GetMapCatsResponseDto> {
    this.assertValidBounds(query);

    const userId = user?.id ?? null;
    const caredOnly = query.caredOnly === true && userId !== null;

    const { visible } = await this.collectVisible(query, caredOnly ? userId : null);

    const center: LatLng = {
      lat: (query.swLat + query.neLat) / 2,
      lng: (query.swLng + query.neLng) / 2,
    };
    // 💡 흐린 좌표 기준으로 정렬한다(핀과 같은 위치). 같은 거리면 id가 작은 쪽이 먼저.
    const nearestIds = visible
      .map((r) => ({ id: r.id, score: distanceScore(r, center) }))
      .sort((a, b) => a.score - b.score || a.id - b.id)
      .slice(0, MAP_CAT_LIST_LIMIT)
      .map((r) => r.id);

    const rows = await this.repository.findCatSummaries(nearestIds);
    const byId = new Map(rows.map((r) => [r.id, r]));

    return {
      cats: nearestIds.flatMap((id) => {
        const r = byId.get(id);
        return r
          ? [
              {
                catId: r.id,
                name: r.name,
                note: r.note,
                attribute: r.attribute,
                earCut: r.earCut,
                isRare: r.isRare,
                cutoutImageUrl: r.cutoutImageUrl,
                artBgUrl: r.artBgUrl,
              },
            ]
          : [];
      }),
    };
  }

  private assertValidBounds(query: GetMapPinsQueryDto) {
    if (query.swLat >= query.neLat || query.swLng >= query.neLng) {
      throw new BadRequestException('지도 범위가 올바르지 않습니다.');
    }
  }

  /** 핀과 목록이 같이 쓰는 후보: 화면 범위 안의 공개 고양이(최신 300개), 흐린 좌표 기준. */
  private async collectVisible(query: GetMapPinsQueryDto, caredByUserId: number | null) {
    const rows = await this.repository.findCatPins({
      bounds: expandBoundsToCells(query),
      filter: this.catsService.publicFilter(),
      caredByUserId,
      limit: MAP_PIN_LIMIT + 1,
    });

    const truncated = rows.length > MAP_PIN_LIMIT;
    const limited = truncated ? rows.slice(0, MAP_PIN_LIMIT) : rows;
    const visible = limited
      .map((r) => ({ id: r.id, ...blurCatLocation(r) }))
      .filter((r) => isInBounds(r, query));

    return { visible, truncated };
  }
}
