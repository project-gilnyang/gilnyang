// ══════════════════════════════════════════════════════════════
// 👤 담당: C — NestJS DI 연결
// 📍 이 파일: apps/server/src/feeding-spots/feeding-spots.module.ts
// 🔨 상태: FeedingSpotsController · SpotService 등록(2026-12-22) · SpotCreateService · SpotDeleteService · SpotUpdateService 등록(2026-12-28). setHidden 구현(2026-12-29).
// 🔗 협력 및 연결 — feeding-spots.controller.ts, feeding-spots.service.ts, spot-core.module.ts(저장소 제공), app.module.ts.
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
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
import { Module } from '@nestjs/common';

import { CareLogsModule } from '../care-logs/care-logs.module.js';
import { FeedingSosModule } from '../feeding-sos/feeding-sos.module.js';
import { NeighborhoodsModule } from '../neighborhoods/neighborhoods.module.js';
import { UploadsModule } from '../uploads/uploads.module.js';
import { FeedingSpotsController } from './feeding-spots.controller.js';
import { SpotService } from './feeding-spots.service.js';
import { SpotCoreModule } from './spot-core.module.js';
import { SpotCreateService } from './spot-create.service.js';
import { SpotDeleteService } from './spot-delete.service.js';
import { SpotUpdateService } from './spot-update.service.js';
import { SpotDetailService } from './spot-detail.service.js';

// canView · changeFeedCount와 저장소는 leaf인 SpotCoreModule에 있다(00 §6.5). D는 SpotCoreModule만 import한다.
// 이 module은 SpotService(findVisibleNear · setHidden · softDeleteAllByAuthor)를 export한다.
@Module({
  imports: [SpotCoreModule, FeedingSosModule, CareLogsModule, UploadsModule, NeighborhoodsModule],
  controllers: [FeedingSpotsController],
  providers: [
    SpotService,
    SpotDetailService,
    SpotCreateService,
    SpotDeleteService,
    SpotUpdateService,
  ],
  exports: [SpotService],
})
export class FeedingSpotsModule {}
