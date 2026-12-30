// ══════════════════════════════════════════════════════════════
// 👤 담당: D — DB 접근
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.repository.ts
// 🔨 상태: SOS 마감 함수 2개·reopenByAcceptor·밥자리 화면용 읽기 3개·알림용 밥자리 별칭 읽기 구현(2026-12-20) · API 7개용 함수 구현(2026-12-21) · Cron ② 만료 함수 구현(2026-12-21) · 상세 밥자리 카드 · 첫 사진 읽기 추가(2026-12-22) · Cron ① 후보 찾기 · 알림 표시 함수 구현(2026-12-23) · 요청자 users 행 잠금(lockUserStatus, 운영자 정지 경합, 2026-12-28).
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
import type {
  SosCloseReason,
  SosStatus,
  SosTimeSlot,
  SpotForSosDetail,
} from './feeding-sos.types.js';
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

/** 상태를 바꾼 SOS 한 건에서 알림·후처리에 필요한 칸 (수락 · 완료 · 완료 취소) */
export interface ChangedSos {
  id: number;
  spotId: number;
  requesterId: number;
}

/** Cron ① 시간대 지남 알림에 필요한 칸 (요청자 · 수락자 둘 다 받을 수 있어요) */
export interface TimePassedSos {
  id: number;
  spotId: number;
  requesterId: number;
  acceptedByUserId: number | null;
}

/** SOS API가 읽는 밥자리 칸. canView에 그대로 넘길 수 있어요. */
export interface SpotForSos {
  id: number;
  authorId: number;
  alias: string;
  lat: number;
  lng: number;
  isHiddenByAdmin: boolean;
  deletedAt: Date | null;
}

/** SOS 한 건 (상세 응답 · 권한 판단용) */
export interface SosRow {
  id: number;
  spotId: number;
  requesterId: number;
  /** KST 날짜 'YYYY-MM-DD' */
  targetDate: string;
  timeSlot: SosTimeSlot;
  memo: string;
  status: SosStatus;
  closeReason: SosCloseReason | null;
  acceptedByUserId: number | null;
  acceptedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}

/** SOS 작성 때 넣는 값 */
export interface NewSos {
  spotId: number;
  requesterId: number;
  targetDate: string;
  timeSlot: SosTimeSlot;
  memo: string;
}

const SPOT_FOR_SOS = [
  'id',
  'authorId',
  'alias',
  'lat',
  'lng',
  'isHiddenByAdmin',
  'deletedAt',
] as const;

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

  /** SOS 상세의 밥자리 카드용(Figma ⑦-1 · ⑰ · ㊱). 삭제된 밥자리도 읽어요. 없으면 null. */
  async findSpotForDetail(tx: Tx, spotId: number): Promise<SpotForSosDetail | null> {
    return tx.orm.public.FeedingSpot.where({ id: spotId })
      .select(
        'alias',
        'authorId',
        'regionName',
        'address',
        'lat',
        'lng',
        'isHiddenByAdmin',
        'deletedAt',
      )
      .first();
  }

  /** 밥자리 첫 번째 사진의 S3 키(정렬 순서 가장 앞, 삭제 안 된 것). 없으면 null. */
  async findFirstSpotImageKey(tx: Tx, spotId: number): Promise<string | null> {
    const image = await tx.orm.public.FeedingSpotImage.where({ spotId, deletedAt: null })
      .orderBy((i) => i.sortOrder.asc())
      .select('imageUrl')
      .first();
    return image?.imageUrl ?? null;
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

  // ── SOS API (정책 04 §6.6 ~ §6.11) ──

  /** 밥자리를 읽어요(삭제 포함). 없으면 null. 상세 · 수락이 써요. */
  async findSpot(tx: Tx, spotId: number): Promise<SpotForSos | null> {
    return tx.orm.public.FeedingSpot.where({ id: spotId })
      .select(...SPOT_FOR_SOS)
      .first();
  }

  /**
   * 밥자리를 읽으면서 트랜잭션이 끝날 때까지 그 행을 잠가요(FOR NO KEY UPDATE).
   * 작성 · 완료 · 완료 취소, 돌봄 일지 해제가 같은 밥자리에서 동시에 돌지 않게 해요.
   * NO KEY라서 그 밥자리를 가리키는 행(care_logs · feeding_sos) 추가는 막지 않아요.
   */
  async lockSpot(tx: Tx, spotId: number): Promise<SpotForSos | null> {
    return tx.orm.public.FeedingSpot.where({ id: spotId })
      .select(...SPOT_FOR_SOS)
      .forNoKeyUpdate()
      .first();
  }

  /**
   * 요청한 사람의 users 행을 트랜잭션이 끝날 때까지 FOR SHARE로 잠그고 상태를 읽어요. (A 테이블, 읽기만)
   * 가드는 트랜잭션 전에 상태를 봐서, 그 사이 운영자 정지(A3)가 커밋되면 정지된 사람의 SOS가 남아요.
   * 정지는 users 행을 UPDATE하므로 이 잠금과 서로 기다려요:
   *   · 정지가 먼저 → 커밋을 기다렸다가 SUSPENDED를 읽어요(호출하는 쪽이 거절)
   *   · 이쪽이 먼저 → 정지가 기다렸다가, 그 뒤 마감 · 다시 열기가 이번 SOS까지 정리해요
   * 잠금 순서는 users → feeding_spots → feeding_sos예요(정지도 users → feeding_sos라 교착 없음).
   */
  async lockUserStatus(tx: Tx, userId: number): Promise<string | null> {
    const row = await tx.orm.public.User.where({ id: userId }).select('status').forShare().first();
    return row?.status ?? null;
  }

  /** 그 밥자리에 활성 SOS(OPEN · ACCEPTED)가 있나요? */
  async hasActiveSos(tx: Tx, spotId: number): Promise<boolean> {
    const row = await tx.orm.public.FeedingSos.where({ spotId })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .select('id')
      .first();
    return row !== null;
  }

  /** SOS를 OPEN으로 만들고 id를 돌려줘요. */
  async createSos(tx: Tx, input: NewSos): Promise<number> {
    const created = await tx.orm.public.FeedingSos.create(input);
    return created.id;
  }

  /** SOS 한 건. 없으면 null. */
  async findSosById(tx: Tx, sosId: number): Promise<SosRow | null> {
    return tx.orm.public.FeedingSos.where({ id: sosId })
      .select(
        'id',
        'spotId',
        'requesterId',
        'targetDate',
        'timeSlot',
        'memo',
        'status',
        'closeReason',
        'acceptedByUserId',
        'acceptedAt',
        'completedAt',
        'createdAt',
      )
      .first();
  }

  /** 요청자 닉네임(상세 제목 줄). 없으면 null. */
  async findNickname(tx: Tx, userId: number): Promise<string | null> {
    const user = await tx.orm.public.User.where({ id: userId }).select('nickname').first();
    return user?.nickname ?? null;
  }

  /** 요청자 마감: 화면이 알던 상태(expectedStatus) 그대로일 때만 CLOSED(OWNER_CLOSED). 0개면 409. */
  async closeByRequester(
    tx: Tx,
    sosId: number,
    requesterId: number,
    expectedStatus: 'OPEN' | 'ACCEPTED',
  ): Promise<ClosedSos[]> {
    return tx.orm.public.FeedingSos.where({ id: sosId, requesterId, status: expectedStatus })
      .select('id', 'spotId', 'acceptedByUserId')
      .updateAll({ status: 'CLOSED', closeReason: 'OWNER_CLOSED', closedAt: new Date() });
  }

  /** 수락: OPEN이고 대상일이 오늘 이후일 때만 ACCEPTED. 동시에 눌러도 한 명만 1개를 받아요. */
  async acceptOpen(tx: Tx, sosId: number, userId: number, today: string): Promise<ChangedSos[]> {
    return tx.orm.public.FeedingSos.where({ id: sosId, status: 'OPEN' })
      .where((s) => s.targetDate.gte(today))
      .select('id', 'spotId', 'requesterId')
      .updateAll({ status: 'ACCEPTED', acceptedByUserId: userId, acceptedAt: new Date() });
  }

  /** 포기: 내가 수락한 ACCEPTED이고 대상일 자정 전일 때만 OPEN으로. */
  async giveUp(tx: Tx, sosId: number, userId: number, today: string): Promise<ReopenedSos[]> {
    return tx.orm.public.FeedingSos.where({
      id: sosId,
      acceptedByUserId: userId,
      status: 'ACCEPTED',
    })
      .where((s) => s.targetDate.gte(today))
      .select('id', 'spotId', 'requesterId')
      .updateAll({ status: 'OPEN', acceptedByUserId: null, acceptedAt: null });
  }

  /** 완료: 내가 수락한 ACCEPTED이고 대상일이 오늘일 때만 COMPLETED. */
  async complete(tx: Tx, sosId: number, userId: number, today: string): Promise<ChangedSos[]> {
    return tx.orm.public.FeedingSos.where({
      id: sosId,
      acceptedByUserId: userId,
      status: 'ACCEPTED',
      targetDate: today,
    })
      .select('id', 'spotId', 'requesterId')
      .updateAll({ status: 'COMPLETED', completedAt: new Date() });
  }

  /** 완료 취소: 내가 완료한 COMPLETED이고 대상일 자정 전일 때만 ACCEPTED로. */
  async cancelComplete(
    tx: Tx,
    sosId: number,
    userId: number,
    today: string,
  ): Promise<ChangedSos[]> {
    return tx.orm.public.FeedingSos.where({
      id: sosId,
      acceptedByUserId: userId,
      status: 'COMPLETED',
    })
      .where((s) => s.targetDate.gte(today))
      .select('id', 'spotId', 'requesterId')
      .updateAll({ status: 'ACCEPTED', completedAt: null });
  }

  /** 그 밥자리 · 그날 COMPLETED SOS가 하나라도 남아 있나요? (완료 취소 후 이웃 기록을 지울지 판단) */
  async hasCompletedSosOn(tx: Tx, spotId: number, date: string): Promise<boolean> {
    const row = await tx.orm.public.FeedingSos.where({
      spotId,
      targetDate: date,
      status: 'COMPLETED',
    })
      .select('id')
      .first();
    return row !== null;
  }

  // ── 완료 · 완료 취소의 급식 기록 (care_logs도 D 테이블) ──

  /** 그날 SOS_NEIGHBOR 기록을 만들어요. 이미 있으면(OWNER · SOS_NEIGHBOR) 건너뜀. 1 = 새로 생김. */
  async createNeighborLogIfAbsent(
    tx: Tx,
    spotId: number,
    userId: number,
    date: string,
  ): Promise<number> {
    return tx.orm.public.CareLog.createAndCount(
      [{ spotId, careDate: date, fedByType: 'SOS_NEIGHBOR', fedByUserId: userId }],
      { onConflict: 'skip', conflictOn: ['spotId', 'careDate'] },
    );
  }

  /** 그날 SOS_NEIGHBOR 기록만 지워요(OWNER는 남김). 지운 행 수(0 또는 1). */
  async deleteNeighborLog(tx: Tx, spotId: number, date: string): Promise<number> {
    return tx.orm.public.CareLog.where({
      spotId,
      careDate: date,
      fedByType: 'SOS_NEIGHBOR',
    }).deleteAndCount();
  }

  // ── Cron ①용 ──

  /**
   * Cron ①: 오늘 SOS 중 시간대가 지났는데 아직 알리지 않은 활성 SOS (정책 04 §10.1).
   * 그날 그 밥자리에 급식 기록(care_logs)이 이미 있으면 빼요 — 작성자가 직접 줬으면 알리지 않음.
   */
  async findTimePassedCandidates(
    tx: Tx,
    today: string,
    slots: SosTimeSlot[],
  ): Promise<TimePassedSos[]> {
    if (slots.length === 0) return [];

    const candidates = await tx.orm.public.FeedingSos.where({
      targetDate: today,
      timeSlotNotifiedAt: null,
    })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .where((s) => s.timeSlot.in(slots))
      .select('id', 'spotId', 'requesterId', 'acceptedByUserId')
      .all();
    if (candidates.length === 0) return [];

    // care_logs는 (spot_id, care_date)가 UNIQUE라 밥자리 · 날짜마다 최대 1행 (OWNER · SOS_NEIGHBOR 모두)
    const fed = await tx.orm.public.CareLog.where({ careDate: today })
      .where((l) => l.spotId.in(candidates.map((sos) => sos.spotId)))
      .select('spotId')
      .all();
    const fedSpotIds = new Set(fed.map((log) => log.spotId));
    return candidates.filter((sos) => !fedSpotIds.has(sos.spotId));
  }

  /**
   * Cron ①: 알림 보내기 전에 먼저 표시해요 (중복 방지).
   * 아직 표시 전이고 활성일 때만 바뀌어요. 0행이면 다른 회차가 이미 보냈거나, 그사이 완료 · 마감됨 → 알리지 않음.
   */
  async markTimeSlotNotified(tx: Tx, sosId: number): Promise<TimePassedSos[]> {
    return tx.orm.public.FeedingSos.where({ id: sosId, timeSlotNotifiedAt: null })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .select('id', 'spotId', 'requesterId', 'acceptedByUserId')
      .updateAll({ timeSlotNotifiedAt: new Date() });
  }

  // ── Cron ②용 ──

  /** Cron ②: 대상일이 지난 활성 SOS를 EXPIRED로 바꾸고, 바뀐 행을 돌려줘요. */
  async expireOverdue(tx: Tx, today: string): Promise<ChangedSos[]> {
    return tx.orm.public.FeedingSos.where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .where((s) => s.targetDate.lt(today))
      .select('id', 'spotId', 'requesterId')
      .updateAll({ status: 'EXPIRED' });
  }
}
