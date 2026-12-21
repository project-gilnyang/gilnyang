// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책
// 📍 이 파일: apps/server/src/map/map.service.ts
// 🔨 상태: 구현(2026-12-21) — GET /map/pins만. 밥자리 핀은 feeding-spots/nearby가 맡는다.
// 🔗 협력 및 연결 — map.controller.ts, map.repository.ts, cats/cats.service.ts(publicFilter), cats/cat-location.ts(위치 흐리기).
// 📚 근거 — 03 §6.2·§8.1.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 고양이 핀 최대 300 + truncated; B publicFilter 사용. 밥자리 핀은 nearby API만.
// GET /api/v1/map/pins | 가드 M, oA | **고양이 핀만** (화면 범위, `caredOnly`, 최대 300 + `truncated`). B `publicFilter`로 정지 · 숨김 · 삭제 제외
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

import { blurCatLocation, expandBoundsToCells, isInBounds } from '../cats/cat-location.js';
import { CatsService } from '../cats/cats.service.js';
import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { GetMapPinsQueryDto, GetMapPinsResponseDto } from './dto/get-map-pins.dto.js';
import { MapRepository } from './map.repository.js';

// 한 번에 내려주는 핀 최대 개수
const MAP_PIN_LIMIT = 300;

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
    // 남서 < 북동이 아니면(뒤집힌 범위·날짜 변경선 걸침) 지원하지 않는다.
    if (query.swLat >= query.neLat || query.swLng >= query.neLng) {
      throw new BadRequestException('지도 범위가 올바르지 않습니다.');
    }

    const userId = user?.id ?? null;
    // ♡ 필터는 로그인한 경우에만 적용한다. 비로그인이면 무시하고 전체 핀을 준다(⓪ 안내는 화면 몫).
    const caredOnly = query.caredOnly === true && userId !== null;

    // 300개보다 많은지 알기 위해 하나 더(301개) 가져온다.
    const rows = await this.repository.findCatPins({
      // 실제 좌표를 화면 범위 그대로 찾으면 범위를 좁혀 가며 정확한 위치를 알아낼 수 있다.
      bounds: expandBoundsToCells(query),
      filter: this.catsService.publicFilter(),
      caredByUserId: caredOnly ? userId : null,
      limit: MAP_PIN_LIMIT + 1,
    });

    // 300개보다 많은지 판단.
    const truncated = rows.length > MAP_PIN_LIMIT;
    // 300개보다 많으면 300개까지 자르고, 아니면 전체 반환.
    const limited = truncated ? rows.slice(0, MAP_PIN_LIMIT) : rows;
    // 내 고양이도 포함해 모두 흐린 좌표로 바꾸고, 그 점이 화면 안에 있는 핀만 남긴다.
    const visible = limited
      .map((r) => ({ id: r.id, ...blurCatLocation(r) }))
      .filter((r) => isInBounds(r, query));

    // 비 로그인: 빈 명단, 로그인: 필터 적용 여부에 따라 챙기는 고양이 ID 목록 구한다.
    const visibleIds = visible.map((r) => r.id);

    let caredIds = new Set<number>();
    if (userId !== null && visibleIds.length > 0) {
      // ♡ 필터면 이미 내가 챙기는 고양이만 가져왔으니 전부 true예요. 따로 조회하지 않아요.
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
}
