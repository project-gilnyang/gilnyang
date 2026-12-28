// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책
// 📍 이 파일: apps/server/src/neighborhoods/neighborhoods.service.ts
// 🔨 상태: setInitial · findGuardianIdsWithin · removeAllByUser · isWithinActivityRange 구현. 검색은 neighborhood-search.service.ts, 내 활동 동네 API는 my-neighborhoods.service.ts.
// 🔗 협력 및 연결 — neighborhoods.controller.ts, neighborhoods.module.ts, neighborhoods.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.12 동네 검색 `NeighborhoodSearch`, 6.13 `setInitial` (14일 제한)
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 동네 1~2곳, 변경 14일 제한, 중심 반경 3km; PostGIS 사용.
// GET /api/v1/neighborhoods/search | 가드 M, A, S | 법정동 검색 (위저드 · 마이 공용)
// GET /api/v1/me/neighborhoods | 가드 M, A, G, S | 활동 동네
// POST /api/v1/me/neighborhoods | 가드 M, A, G, S | 동네 2 추가 (+14일)
// PATCH /api/v1/me/neighborhoods/:slot | 가드 M, A, G, S | 동네 바꾸기 (14일 안이면 `400`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SpotCoreService.canView(user, spot)` | 밥자리 열람 가능? (3km · 숨김 · 삭제 · 작성자 `ACTIVE`, 작성자 예외) | 없음 | D SOS
// `SpotService.findVisibleNear(user, bounds)` | 지도용 밥자리 목록 | 없음 | `GET /feeding-spots/nearby`
// `SpotService.setHidden(tx, spotId, hidden, adminId)` | 밥자리 운영자 숨김 | 없음 | C `A6`
// `SpotService.softDeleteAllByAuthor(tx, userId)` | 탈퇴자 밥자리 모두 삭제 (+ D 함수로 SOS 마감 · 오늘 기록 정리) | 없음 (SOS 알림은 D 함수) | A 탈퇴
// `SpotCoreService.changeFeedCount(tx, spotId, ±1)` | 누적 급식 수 (0 미만 방지) | 없음 | D 급식 기록 · SOS 완료 · 완료 취소
// `NeighborhoodService.setInitial(tx, userId, regions)` | 동네 1~2곳 + 14일 제한 | 없음 | D 승급 A · D `approve`
// `NeighborhoodService.findGuardianIdsWithin(lat, lng, km = 3, { excludeUserId })` | 반경 안 `ACTIVE` 수호집사 ID (PostGIS) | 없음 | B 응급 제보, D SOS
// `NeighborhoodService.removeAllByUser(tx, userId)` | 탈퇴자의 활동 동네 삭제 | 없음 | A 탈퇴

import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DISTANCE, PERIOD_DAYS, dayjs } from '@gilnyang/shared';
import { NeighborhoodRepository } from './neighborhoods.repository.js';

import type { Tx } from '../common/transaction/transaction.types.js';

/** setInitial이 저장할 동네 한 곳. user_neighborhoods의 slot · region_code · region_name · lat · lng이다. */
export interface InitialRegion {
  /** 동네 칸 번호(1 또는 2). user_neighborhoods.slot */
  slot: 1 | 2;
  regionCode: string;
  regionName: string;
  lat: number;
  lng: number;
}

@Injectable()
export class NeighborhoodService {
  constructor(private readonly repository: NeighborhoodRepository) {}

  /**
   * 활동 동네 1~2곳을 처음 저장한다. 동네마다 locked_until = 지금 + 14일. 이미 동네가 있으면 오류. (정책 03 §6.13)
   * 부르는 곳: D 승급 A · D `approve`(승급 B 승인) — D가 넘긴 tx 안에서
   */
  async setInitial(tx: Tx, userId: number, regions: InitialRegion[]): Promise<void> {
    const slots = new Set(regions.map((region) => region.slot));
    const codes = new Set(regions.map((region) => region.regionCode));
    const valid =
      (regions.length === 1 || regions.length === 2) &&
      regions.every((region) => region.slot === 1 || region.slot === 2) &&
      slots.size === regions.length &&
      codes.size === regions.length;
    if (!valid) {
      throw new BadRequestException('활동 동네는 서로 다른 1~2곳이어야 해요.');
    }
    if (await this.repository.existsByUser(tx, userId)) {
      throw new ConflictException('이미 활동 동네가 있어요.');
    }

    const lockedUntil = dayjs().add(PERIOD_DAYS.neighborhoodChangeLock, 'day').toDate();
    for (const { slot, regionCode, regionName, lat, lng } of regions) {
      await this.repository.create(tx, {
        userId,
        slot,
        regionCode,
        regionName,
        lat,
        lng,
        lockedUntil,
      });
    }
  }

  /**
   * 좌표에서 km 반경 안에 활동 동네 중심이 하나라도 있는 ACTIVE 수호집사의 ID 목록. (정책 03 §6.13)
   * 정지·탈퇴 제외, excludeUserId(작성자)는 제외. PostGIS(ST_DWithin) 사용.
   * 부르는 곳: B 응급 제보, D SOS(마감 안내를 볼 수 있는지 확인)
   */
  async findGuardianIdsWithin(
    lat: number,
    lng: number,
    km: number = DISTANCE.activityRadiusKm,
    options: { excludeUserId?: number } = {},
  ): Promise<number[]> {
    return this.repository.findGuardianIdsWithin(lat, lng, km * 1000, options.excludeUserId);
  }

  /**
   * 좌표가 내 활동 동네 중심 중 하나에서 3km 안인가. 동네가 없으면 false. (정책 03 §6.5)
   * 부르는 곳: C 밥자리 등록
   */
  async isWithinActivityRange(userId: number, lat: number, lng: number): Promise<boolean> {
    return this.repository.existsWithin(userId, lat, lng, DISTANCE.activityRadiusM);
  }

  /**
   * 탈퇴자의 활동 동네(user_neighborhoods)를 모두 삭제한다. (정책 03 §5.2 · 01 탈퇴)
   * 부르는 곳: A 탈퇴 — A가 넘긴 tx 안에서
   */
  async removeAllByUser(tx: Tx, userId: number): Promise<void> {
    await this.repository.removeAllByUser(tx, userId);
  }
}
