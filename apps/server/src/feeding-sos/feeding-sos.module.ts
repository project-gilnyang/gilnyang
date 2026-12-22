// ══════════════════════════════════════════════════════════════
// 👤 담당: D — NestJS DI 연결
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.module.ts
// 🔨 상태: 공유 함수 스텁 연결(SosService export) · 알림(NotificationsModule) 연결(2026-12-20) · 컨트롤러 · 밥자리(SpotCoreModule) 연결(2026-12-21) · 스케줄러(Cron ②) 연결(2026-12-21) · 동네(NeighborhoodsModule) 연결(2026-12-22) · 사진 서명(UploadsModule) 연결(2026-12-22).
// 🔗 협력 및 연결 — feeding-sos.controller.ts, feeding-sos.repository.ts, feeding-sos.scheduler.ts, feeding-sos.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.11 SOS 상세를 볼 수 있는 사람 (`GET /feeding-sos/:id`)
//
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// 활성 SOS 밥자리당 1개; 원자 수락 및 409; Cron ①② 5분마다; KST 자정 API에서도 검증.
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S | SOS 작성 (밥자리당 활성 1개 · 오늘~다음 주 일요일 · 지난 시간대 `400` · 3km 이웃 알림)
// GET /api/v1/feeding-sos/:sosId | 가드 M, A, G, S | 상세 (`canView` + 수락자 예외, `㊱` · `㊱-1` · `㉟`)
// POST /api/v1/feeding-sos/:sosId/close | 가드 M, A, G, S | 요청자 마감 (`expectedStatus` → `409`)
// POST /api/v1/feeding-sos/:sosId/accept | 가드 M, A, G, S | 수락 (원자 UPDATE, 남이 먼저면 `409` → `㉑`)
// POST /api/v1/feeding-sos/:sosId/give-up | 가드 M, A, G, S | 포기 → `OPEN` (자정 전)
// POST /api/v1/feeding-sos/:sosId/complete | 가드 M, A, G, S | 완료 → 이웃 급식 기록 + C `changeFeedCount` (자정 전)
// POST /api/v1/feeding-sos/:sosId/cancel-complete | 가드 M, A, G, S | 완료 취소 (자정 전 · 새 SOS 있으면 `⑳-2`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
// `GuardianApplicationService.removeAllByUser(tx, userId)` | 탈퇴자의 승급 B 신청 · 증빙 사진 · 희망 동네 삭제, 사진 파일은 커밋 후 S3 삭제 | 없음 | A 탈퇴

import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SosService } from './feeding-sos.service.js';
import { FeedingSosRepository } from './feeding-sos.repository.js';
import { FeedingSosController } from './feeding-sos.controller.js';
import { SpotCoreModule } from '../feeding-spots/spot-core.module.js';
import { SosScheduler } from './feeding-sos.scheduler.js';
import { NeighborhoodsModule } from '../neighborhoods/neighborhoods.module.js';
import { UploadsModule } from '../uploads/uploads.module.js';

@Module({
  imports: [NotificationsModule, SpotCoreModule, NeighborhoodsModule, UploadsModule],
  controllers: [FeedingSosController],
  providers: [SosService, FeedingSosRepository, SosScheduler],
  exports: [SosService],
})
export class FeedingSosModule {}
