// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.service.ts
// 🔨 상태: closeActiveBySpot·closeActiveByRequester·reopenByAcceptor·getSpotSosView 구현(2026-12-17) · 알림(afterCommit+notify) 연결(2026-12-20). API 함수는 미구현.
// 🔗 협력 및 연결 — feeding-sos.controller.ts, feeding-sos.module.ts, feeding-sos.repository.ts, feeding-sos.scheduler.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.11 SOS 상세를 볼 수 있는 사람 (`GET /feeding-sos/:id`)
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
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

import { Injectable, NotFoundException } from '@nestjs/common';

import type { SosCloseReason, SpotSosViewResult } from './feeding-sos.types.js';
import { type ClosedSos, FeedingSosRepository } from './feeding-sos.repository.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { nowKst } from '@gilnyang/shared';
import { decideSpotSosView } from './spot-sos-view.js';
import { NotificationService } from '../notifications/notifications.service.js';
import { afterCommit } from '../common/transaction/after-commit.js';

@Injectable()
export class SosService {
  constructor(
    private readonly feedingSosRepository: FeedingSosRepository,
    private readonly notificationService: NotificationService,
  ) {}

  async closeActiveBySpot(tx: Tx, spotId: number, reason: SosCloseReason): Promise<void> {
    const closed = await this.feedingSosRepository.closeActiveBySpot(tx, spotId, reason);
    await this.notifyClosedAcceptors(tx, closed);
  }

  async closeActiveByRequester(tx: Tx, userId: number, reason: SosCloseReason): Promise<void> {
    const closed = await this.feedingSosRepository.closeActiveByRequester(tx, userId, reason);
    await this.notifyClosedAcceptors(tx, closed);
  }

  /** 마감된 SOS 중 수락자가 있었던 것만 골라 SOS_CLOSED 알림을 예약해요. */
  private async notifyClosedAcceptors(tx: Tx, closed: ClosedSos[]): Promise<void> {
    const spotIds = closed.map((sos) => sos.spotId);
    if (spotIds.length === 0) return;

    const spots = await this.feedingSosRepository.findSpotAliases(tx, spotIds);
    const aliasBySpot = new Map(spots.map((spot) => [spot.id, spot.alias]));

    for (const sos of closed) {
      const userId = sos.acceptedByUserId;
      if (userId === null) continue;
      afterCommit(tx, () =>
        this.notificationService.notify({
          userId,
          type: 'SOS_CLOSED',
          title: '🍚 급식 SOS가 마감됐어요',
          targetType: 'SOS',
          targetId: sos.id,
          targetName: aliasBySpot.get(sos.spotId) ?? '',
        }),
      );
    }
  }

  async reopenByAcceptor(tx: Tx, userId: number): Promise<void> {
    const reopened = await this.feedingSosRepository.reopenByAcceptor(tx, userId);

    const spotIds = reopened.map((sos) => sos.spotId);
    if (spotIds.length === 0) return;

    const spots = await this.feedingSosRepository.findSpotAliases(tx, spotIds);
    const aliasBySpot = new Map(spots.map((spot) => [spot.id, spot.alias]));

    for (const sos of reopened) {
      afterCommit(tx, () =>
        this.notificationService.notify({
          userId: sos.requesterId,
          type: 'SOS_REOPENED',
          title: '🚨 급식 SOS가 다시 열렸어요',
          targetType: 'SOS',
          targetId: sos.id,
          targetName: aliasBySpot.get(sos.spotId) ?? '',
        }),
      );
    }
  }

  /** 정책 04 §6.12 — C의 밥자리 상세가 아래 버튼을 정할 view를 돌려줘요 (읽기 전용). */
  async getSpotSosView(viewer: { id: number }, spotId: number): Promise<SpotSosViewResult> {
    // 오늘(KST) 범위 [start, end). nowKst()를 한 번만 불러 자정 경계에서 두 값이 어긋나지 않게 해요.
    const todayStart = nowKst().startOf('day');
    const start = todayStart.toDate();
    const end = todayStart.add(1, 'day').toDate();
    const [spot, activeSos, completedToday] = await Promise.all([
      this.feedingSosRepository.findSpotForSosView(spotId),
      this.feedingSosRepository.findActiveSosBySpot(spotId),
      this.feedingSosRepository.findCompletedSosBySpot(spotId, start, end),
    ]);

    // C가 밥자리 존재를 먼저 확인하고 부르므로, 없으면 잘못된 호출이에요 (결정 2026-12-17: 404).
    if (spot === null) {
      // TODO(A 오류 필터 확정 후): 오류 code 붙이기
      throw new NotFoundException();
    }

    return decideSpotSosView(viewer.id, spot, activeSos, completedToday);
  }
}
