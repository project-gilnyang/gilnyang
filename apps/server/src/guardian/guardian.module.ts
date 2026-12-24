// ══════════════════════════════════════════════════════════════
// 👤 담당: D — NestJS DI 연결
// 📍 이 파일: apps/server/src/guardian/guardian.module.ts
// 🔨 상태: 공유 함수 스텁 연결(GuardianApplicationService export) · 알림(NotificationsModule) 연결(2026-12-20) · A UsersModule(promote) 연결(2026-12-21) · controller · E InviteCodesModule(consume · check) · C NeighborhoodsModule(setInitial) 연결(2026-12-23) · B UploadsModule(S3 삭제, removeAllByUser) 연결(2026-12-24).
// 🔗 협력 및 연결 — guardian.controller.ts, guardian.repository.ts, guardian.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.17 승급 심사 처리 — `GuardianApplicationService.approve` · `reject` (✅ 2026.12.04)
//
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// 승급 A는 E consume → A promote → C setInitial; 승급 B 승인/반려 처리 주인은 D.
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S | 초대 코드 즉시 승급 (E `consume` → A `promote` → C `setInitial`)
// GET /api/v1/guardian/applications/me | 가드 M, A | 내 심사 중 신청
// POST /api/v1/guardian/applications | 가드 M, A, S | 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
// `GuardianApplicationService.removeAllByUser(tx, userId)` | 탈퇴자의 승급 B 신청 · 증빙 사진 · 희망 동네 삭제, 사진 파일은 커밋 후 S3 삭제 | 없음 | A 탈퇴

import { Module } from '@nestjs/common';
import { InviteCodesModule } from '../invite-codes/invite-codes.module.js';
import { NeighborhoodsModule } from '../neighborhoods/neighborhoods.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { UploadsModule } from '../uploads/uploads.module.js';
import { UsersModule } from '../users/users.module.js';
import { GuardianController } from './guardian.controller.js';
import { GuardianApplicationService } from './guardian.service.js';
import { GuardianRepository } from './guardian.repository.js';

@Module({
  imports: [
    NotificationsModule,
    UsersModule,
    InviteCodesModule,
    NeighborhoodsModule,
    UploadsModule,
  ],
  controllers: [GuardianController],
  providers: [GuardianApplicationService, GuardianRepository],
  exports: [GuardianApplicationService],
})
export class GuardianModule {}
