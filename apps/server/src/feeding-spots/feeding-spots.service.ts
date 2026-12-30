// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책
// 📍 이 파일: apps/server/src/feeding-spots/feeding-spots.service.ts
// 🔨 상태: findVisibleNear(nearby) 구현(2026-12-22) · softDeleteAllByAuthor(2026-12-28) · setHidden(2026-12-29).
// 🔗 협력 및 연결 — feeding-spots.controller.ts, feeding-spots.module.ts, feeding-spots.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 §6.2(지도 밥자리 핀) · §6.8 · §6.14, 06 API.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// nearby 먼저 등록. PostGIS 3km 검증; 이웃 응답 주소 제외; 삭제 시 D 함수 호출.
// GET /api/v1/feeding-spots/nearby | 가드 M, A, G, S | 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)
// POST /api/v1/feeding-spots | 가드 M, A, G, S | 등록 (사진 1~3 · 별칭 ≤20 · 메모 ≤200 · 서버 3km 검증)
// GET /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 상세 + `view`(D `getSpotSosView`). 이웃 응답에 `address` 없음
// PATCH /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 수정 (활성 SOS면 위치 변경 `400`)
// DELETE /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 삭제 (쿼리 `expectedSosStatus=NONE\|OPEN\|ACCEPTED` → `409`, D 함수로 SOS 마감 · 오늘 기록 정리)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SpotCoreService.canView(user, spot)` | 밥자리 열람 가능? (3km · 숨김 · 삭제 · 작성자 `ACTIVE`, 작성자 예외) | 없음 | D SOS
// `SpotService.findVisibleNear(user, bounds)` | 지도용 밥자리 목록 | 없음 | `GET /feeding-spots/nearby`
// `SpotService.setHidden(tx, spotId, hidden, adminId)` | 밥자리 운영자 숨김 | 없음 | C `A6`
// `SpotService.softDeleteAllByAuthor(tx, userId)` | 탈퇴자 밥자리 모두 삭제 (+ D 함수로 SOS 마감 · 오늘 기록 정리) | 없음 (SOS 알림은 D 함수) | A 탈퇴
// `SpotCoreService.changeFeedCount(tx, spotId, ±1)` | 누적 급식 수 (0 미만 방지) | 없음 | D 급식 기록 · SOS 완료 · 완료 취소
// `NeighborhoodService.setInitial(tx, userId, regions)` | 동네 1~2곳 + 14일 제한 | 없음 | D 승급 A · D `approve`
// `NeighborhoodService.findGuardianIdsWithin(lat, lng, km = 3, { excludeUserId })` | 반경 안 `ACTIVE` 수호집사 ID (PostGIS) | 없음 | B 응급 제보, D SOS
// `NeighborhoodService.removeAllByUser(tx, userId)` | 탈퇴자의 활동 동네 삭제 | 없음 | A 탈퇴
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { FeedingSpotsRepository } from './feeding-spots.repository.js';
import type { MapBounds, NearbySpots } from './feeding-spots.types.js';
import { SpotDeleteService } from './spot-delete.service.js';

/** 지도 밥자리 핀 상한 (03 §6.2) */
const SPOT_PIN_LIMIT = 300;

@Injectable()
export class SpotService {
  constructor(
    private readonly repository: FeedingSpotsRepository,
    private readonly spotDelete: SpotDeleteService,
  ) {}

  /**
   * 지도에 그릴 밥자리 목록. canView와 같은 기준이다. (정책 03 §6.2)
   * 부르는 곳: C `GET /feeding-spots/nearby`
   * 최근 등록순 최대 300개, 더 있으면 truncated가 true.
   */
  async findVisibleNear(user: RequestUser, bounds: MapBounds): Promise<NearbySpots> {
    if (bounds.swLat >= bounds.neLat || bounds.swLng >= bounds.neLng) {
      throw new BadRequestException('지도 범위가 올바르지 않습니다.');
    }

    const rows = await this.repository.findVisibleInBounds(user.id, bounds, SPOT_PIN_LIMIT + 1);

    return {
      pins: rows
        .slice(0, SPOT_PIN_LIMIT)
        .map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, hasOpenSos: r.hasOpenSos })),
      truncated: rows.length > SPOT_PIN_LIMIT,
    };
  }

  /**
   * 운영자 숨김 칸(is_hidden_by_admin 등)을 바꾼다. 알림·SOS 마감은 부르는 쪽(A6)이 한다. (정책 03 §6.14)
   * 없거나 삭제된 밥자리면 404다. 부르는 곳: C 어드민 `A6`
   */
  async setHidden(tx: Tx, spotId: number, hidden: boolean, adminId: number): Promise<void> {
    const updated = await this.repository.setHidden(tx, spotId, hidden, adminId);
    if (!updated) throw new NotFoundException('밥자리를 찾을 수 없어요.');
  }

  /**
   * 탈퇴자의 밥자리를 모두 소프트 삭제한다. 밥자리마다 D의 closeActiveBySpot(SPOT_DELETED) ·
   * removeTodayBySpot을 부르고 누적 수를 조정해요. (정책 03 §6.8, 00 §6.2)
   * 부르는 곳: A 회원 탈퇴 (A가 넘긴 tx 안에서)
   */
  async softDeleteAllByAuthor(tx: Tx, userId: number): Promise<void> {
    await this.spotDelete.deleteAllByAuthor(tx, userId);
  }
}
