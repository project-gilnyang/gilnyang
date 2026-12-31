// ══════════════════════════════════════════════════════════════
// 👤 담당: C — NestJS DI 연결
// 📍 이 파일: apps/server/src/neighborhoods/neighborhoods.module.ts
// 🔨 상태: 서비스·저장소·검색 컨트롤러 등록, NeighborhoodService export. 내 활동 동네 API 등록(2026-12-24).
// 🔗 협력 및 연결 — neighborhoods.controller.ts, neighborhoods.repository.ts, neighborhoods.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.12 동네 검색 `NeighborhoodSearch` (1~3주차에 먼저 — D가 기다림)
//
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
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
import { Module } from '@nestjs/common';

import { KakaoLocalClient } from './kakao-local.client.js';
import { NeighborhoodSearchService } from './neighborhood-search.service.js';
import { MeNeighborhoodsController, NeighborhoodsController } from './neighborhoods.controller.js';
import { NeighborhoodRepository } from './neighborhoods.repository.js';
import { MyNeighborhoodsService } from './my-neighborhoods.service.js';
import { NeighborhoodService } from './neighborhoods.service.js';

// 다른 담당 모듈은 imports에 NeighborhoodsModule을 넣으면 NeighborhoodService를 주입받을 수 있다.
@Module({
  controllers: [NeighborhoodsController, MeNeighborhoodsController],
  providers: [
    NeighborhoodService,
    MyNeighborhoodsService,
    NeighborhoodRepository,
    NeighborhoodSearchService,
    KakaoLocalClient,
  ],
  exports: [NeighborhoodService, NeighborhoodSearchService, KakaoLocalClient],
})
export class NeighborhoodsModule {}
