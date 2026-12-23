// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/guardian/guardian.service.ts
// 🔨 상태: reject·approve 구현(2026-12-17) · 알림(afterCommit+notify) 연결(2026-12-20) · 409 오류 문구(message) 추가(2026-12-21) · approve에 A promote 연결(2026-12-21, 실패하면 409 APPLICATION_STATE_CHANGED). approve의 setInitial은 C 확정 후. API 함수는 미구현.
// 🔗 협력 및 연결 — guardian.controller.ts, guardian.module.ts, guardian.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.17 승급 심사 처리 — `GuardianApplicationService.approve` · `reject` (✅ 2026.12.04)
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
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

import { ConflictException, Injectable } from '@nestjs/common';
import type { Tx } from '../common/transaction/transaction.types.js';
import { GuardianRepository } from './guardian.repository.js';
import { ERROR_CODE, ERROR_DEFINITIONS } from '@gilnyang/shared';
import { NotificationService } from '../notifications/notifications.service.js';
import { afterCommit } from '../common/transaction/after-commit.js';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class GuardianApplicationService {
  constructor(
    private readonly guardianRepository: GuardianRepository,
    private readonly notificationService: NotificationService,
    private readonly usersService: UsersService,
  ) {}

  async approve(tx: Tx, applicationId: number, adminId: number): Promise<void> {
    const approved = await this.guardianRepository.approvePending(tx, applicationId, adminId);
    if (approved.length === 0) {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }

    const [application] = approved;
    const applicant = await this.guardianRepository.findApplicantForReview(tx, application.userId);
    // 승급 A로 이미 수호집사 · 정지 · 탈퇴 (04 §6.17 경합)
    if (!applicant || applicant.status !== 'ACTIVE' || applicant.role !== 'BUTLER') {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- C setInitial TODO에서 씀, 확정 후 지우기
    const regions = await this.guardianRepository.findApplicationRegions(tx, applicationId);

    // TODO(C setInitial 확정 후): 신청 동네 1~2곳 + 14일 제한
    //   await this.neighborhoodService.setInitial(tx, application.userId, regions);
    // 수호집사로. 바뀐 행이 없으면(위 확인 뒤 승급 A로 먼저 수호집사가 됨) false → 409
    const promoted = await this.usersService.promote(tx, application.userId, 'EVIDENCE');
    if (!promoted) {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }

    afterCommit(tx, () =>
      this.notificationService.notify({
        userId: application.userId,
        type: 'PROMOTION_RESULT',
        title: '🌿 수호집사 승급 심사가 끝났어요',
        targetId: null,
        targetName: '승급 신청',
        targetType: 'MY_HOME',
      }),
    );
  }

  async reject(tx: Tx, applicationId: number, adminId: number): Promise<void> {
    const rejected = await this.guardianRepository.rejectPending(tx, applicationId, adminId);
    if (rejected.length === 0) {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }
    const [application] = rejected; // 409를 지났으니 정확히 1건

    afterCommit(tx, () =>
      this.notificationService.notify({
        userId: application.userId,
        type: 'PROMOTION_RESULT',
        title: '🌿 수호집사 승급 심사가 끝났어요',
        targetId: null,
        targetName: '승급 신청',
        targetType: 'MY_HOME',
      }),
    );
  }
}
