// ══════════════════════════════════════════════════════════════
// 👤 담당: D — DB 접근
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.repository.ts
// 🔨 상태: SOS 마감 함수 2개·reopenByAcceptor·밥자리 화면용 읽기 3개·알림용 밥자리 별칭 읽기 구현(2026-12-20), API용 함수는 미구현.
// 🔗 협력 및 연결 — feeding-sos.controller.ts, feeding-sos.module.ts, feeding-sos.scheduler.ts, feeding-sos.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.11 SOS 상세를 볼 수 있는 사람 (`GET /feeding-sos/:id`)
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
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

import { Injectable } from '@nestjs/common';
import type { SosCloseReason } from './feeding-sos.types.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';
import type { SosForView, SpotForSosView } from './spot-sos-view.js';

/** 마감된 SOS 한 건에서 알림에 필요한 칸 */
export interface ClosedSos {
  id: number;
  spotId: number;
  acceptedByUserId: number | null;
}

/** 다시 열린 SOS 한 건에서 알림에 필요한 칸 */
export interface ReopenedSos {
  id: number;
  spotId: number;
  requesterId: number;
}

@Injectable()
export class FeedingSosRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 그 밥자리의 활성 SOS를 CLOSED로 바꾸고, 바뀐 행을 돌려줘요. */
  async closeActiveBySpot(tx: Tx, spotId: number, reason: SosCloseReason): Promise<ClosedSos[]> {
    return tx.orm.public.FeedingSos.where({ spotId })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .select('id', 'spotId', 'acceptedByUserId')
      .updateAll({ status: 'CLOSED', closeReason: reason, closedAt: new Date() });
  }

  /** 그 사람이 요청한 활성 SOS를 모두 CLOSED로 바꾸고, 바뀐 행을 돌려줘요. */
  async closeActiveByRequester(
    tx: Tx,
    requesterId: number,
    reason: SosCloseReason,
  ): Promise<ClosedSos[]> {
    return tx.orm.public.FeedingSos.where({ requesterId })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .select('id', 'spotId', 'acceptedByUserId')
      .updateAll({ status: 'CLOSED', closeReason: reason, closedAt: new Date() });
  }

  /** 그 사람이 수락 중인 SOS를 모두 OPEN으로 되돌리고, 바뀐 행을 돌려줘요. */
  async reopenByAcceptor(tx: Tx, userId: number): Promise<ReopenedSos[]> {
    return tx.orm.public.FeedingSos.where({
      acceptedByUserId: userId,
      status: 'ACCEPTED',
    })
      .select('id', 'spotId', 'requesterId')
      .updateAll({ status: 'OPEN', acceptedByUserId: null, acceptedAt: null });
  }

  /** 알림 아래 줄(targetName)에 쓸 밥자리 별칭. 삭제된 밥자리도 읽어요(밥자리 삭제로 마감될 때). */
  async findSpotAliases(tx: Tx, spotIds: number[]): Promise<{ id: number; alias: string }[]> {
    return tx.orm.public.FeedingSpot.where((s) => s.id.in(spotIds))
      .select('id', 'alias')
      .all();
  }

  /** 밥자리 화면 판단용: 작성자·숨김 여부를 읽어요. 없으면 null. */
  async findSpotForSosView(spotId: number): Promise<SpotForSosView | null> {
    return this.prisma.db.orm.public.FeedingSpot.where({ id: spotId })
      .select('authorId', 'isHiddenByAdmin')
      .first();
  }

  /** 그 밥자리의 활성 SOS(OPEN·ACCEPTED)를 읽어요. 밥자리당 최대 1개예요. */
  async findActiveSosBySpot(spotId: number): Promise<SosForView | null> {
    return this.prisma.db.orm.public.FeedingSos.where({ spotId })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .select('id', 'status', 'targetDate', 'timeSlot', 'acceptedByUserId')
      .first();
  }

  /** 그 밥자리에서 [start, end) 사이에 완료된 SOS를 읽어요. */
  async findCompletedSosBySpot(spotId: number, start: Date, end: Date): Promise<SosForView[]> {
    return this.prisma.db.orm.public.FeedingSos.where({ spotId, status: 'COMPLETED' })
      .where((s) => s.completedAt.gte(start))
      .where((s) => s.completedAt.lt(end))
      .select('id', 'status', 'targetDate', 'timeSlot', 'acceptedByUserId')
      .all();
  }
}
