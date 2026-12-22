// ══════════════════════════════════════════════════════════════
// 👤 담당: D — DB 접근
// 📍 이 파일: apps/server/src/care-logs/care-logs.repository.ts
// 🔨 상태: 구현(2026-12-17~18) — C 계약(removeTodayBySpot)용 · API 5개용 함수. 서비스와 같은 순서로 묶었어요. · 급식 기록 · 해제에 밥자리 잠금(2026-12-21, SOS 완료와 경합 방지). · ?date 카드에 첫 사진 서명 URL · 숨김 여부 추가(2026-12-22).
// 🔗 협력 및 연결 — care-logs.controller.ts, care-logs.module.ts, care-logs.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// 하루 밥자리당 기록 1개; KST DATE; SOS_NEIGHBOR 직접 해제 금지; 메모 0자는 삭제.
// GET /api/v1/care-logs/calendar | 가드 M, A, G, S | 달력 범위 + 주황 점 날짜
// GET /api/v1/care-logs?date= | 가드 M, A, G, S | 그날 밥자리 · 급식 상태 · 메모 · `hasEverCreatedSpot`
// POST /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 기록 (`targetDate` ≠ 오늘이면 `400`)
// DELETE /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 해제 (`SOS_NEIGHBOR`는 불가)
// PUT /api/v1/feeding-spots/:spotId/care-memo | 가드 M, A, G, S | 오늘 메모 저장 · 수정 · 0자 삭제
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
// `GuardianApplicationService.removeAllByUser(tx, userId)` | 탈퇴자의 승급 B 신청 · 증빙 사진 · 희망 동네 삭제, 사진 파일은 커밋 후 S3 삭제 | 없음 | A 탈퇴

import { Injectable } from '@nestjs/common';
import type { Tx } from '../common/transaction/transaction.types.js';

// DB 모양 그대로 돌려줘요. 응답 모양(KST 문자열 등)으로 바꾸는 일은 서비스가 해요.
@Injectable()
export class CareLogsRepository {
  // ── C 계약 removeTodayBySpot (deleteMemoBySpotAndDate는 PUT 0자 삭제도 같이 써요) ──

  /** 그 밥자리 · 그날 급식 기록 삭제. 지운 행 수(0 또는 1). */
  async deleteLogBySpotAndDate(tx: Tx, spotId: number, date: string): Promise<number> {
    return tx.orm.public.CareLog.where({ spotId, careDate: date }).deleteAndCount();
  }

  /** 그 밥자리 · 그날 메모 삭제. 지운 행 수(0 또는 1). */
  async deleteMemoBySpotAndDate(tx: Tx, spotId: number, date: string): Promise<number> {
    return tx.orm.public.CareMemo.where({ spotId, memoDate: date }).deleteAndCount();
  }

  // ── 여러 API 공통 ──

  /** 내 밥자리 전부(삭제 포함), 생성 순. calendar · ?date가 써요. */
  async findAllMySpots(
    tx: Tx,
    userId: number,
  ): Promise<
    {
      id: number;
      alias: string;
      createdAt: Date;
      deletedAt: Date | null;
      isHiddenByAdmin: boolean;
    }[]
  > {
    return tx.orm.public.FeedingSpot.where({ authorId: userId })
      .orderBy((s) => s.createdAt.asc())
      .select('id', 'alias', 'createdAt', 'deletedAt', 'isHiddenByAdmin')
      .all();
  }

  /**
   * 밥자리들의 살아 있는 사진(S3 키)을 순서대로 읽어요. ?date 카드의 대표 사진용.
   * C의 feeding_spot_images를 읽기만 해요(정책 04 §4: 다른 담당 테이블 SELECT 허용).
   */
  async findImagesBySpots(
    tx: Tx,
    spotIds: number[],
  ): Promise<{ spotId: number; imageUrl: string }[]> {
    return tx.orm.public.FeedingSpotImage.where((i) => i.spotId.in(spotIds))
      .where({ deletedAt: null })
      .orderBy((i) => i.sortOrder.asc())
      .select('spotId', 'imageUrl')
      .all();
  }

  /** 삭제되지 않은 내 밥자리면 { id }, 아니면 null. POST · DELETE · PUT의 404 판단. */
  async findMySpot(tx: Tx, userId: number, spotId: number): Promise<{ id: number } | null> {
    return tx.orm.public.FeedingSpot.where({ id: spotId, authorId: userId, deletedAt: null })
      .select('id')
      .first();
  }

  /**
   * findMySpot과 같지만 트랜잭션이 끝날 때까지 밥자리 행을 잠가요(FOR NO KEY UPDATE).
   * 급식 기록 · 해제가 같은 밥자리의 SOS 완료 · 완료 취소와 동시에 돌지 않게 해요. POST · DELETE가 써요.
   */
  async lockMySpot(tx: Tx, userId: number, spotId: number): Promise<{ id: number } | null> {
    return tx.orm.public.FeedingSpot.where({ id: spotId, authorId: userId, deletedAt: null })
      .select('id')
      .forNoKeyUpdate()
      .first();
  }

  /** 그 밥자리 · 그날 급식 기록. 없으면 null. POST · DELETE가 써요. */
  async findLogBySpotAndDate(
    tx: Tx,
    spotId: number,
    date: string,
  ): Promise<{ fedByType: 'OWNER' | 'SOS_NEIGHBOR'; fedAt: Date } | null> {
    return tx.orm.public.CareLog.where({ spotId, careDate: date })
      .select('fedByType', 'fedAt')
      .first();
  }

  // ── GET calendar ──

  /** 여러 밥자리의 start~end(포함) 기록 날짜. 같은 날짜가 여러 번 나올 수 있어요(중복 제거는 서비스). */
  async findLogDatesBySpotsBetween(
    tx: Tx,
    spotIds: number[],
    start: string,
    end: string,
  ): Promise<{ careDate: string }[]> {
    return tx.orm.public.CareLog.where((c) => c.spotId.in(spotIds))
      .where((c) => c.careDate.gte(start))
      .where((c) => c.careDate.lte(end))
      .select('careDate')
      .all();
  }

  // ── GET ?date ──

  /** 여러 밥자리의 그날 급식 기록. */
  async findLogsBySpotsAndDate(
    tx: Tx,
    spotIds: number[],
    date: string,
  ): Promise<{ spotId: number; fedByType: 'OWNER' | 'SOS_NEIGHBOR'; fedAt: Date }[]> {
    return tx.orm.public.CareLog.where((c) => c.spotId.in(spotIds))
      .where({ careDate: date })
      .select('spotId', 'fedByType', 'fedAt')
      .all();
  }

  /** 여러 밥자리의 그날 메모. */
  async findMemosBySpotsAndDate(
    tx: Tx,
    spotIds: number[],
    date: string,
  ): Promise<{ spotId: number; content: string }[]> {
    return tx.orm.public.CareMemo.where((c) => c.spotId.in(spotIds))
      .where({ memoDate: date })
      .select('spotId', 'content')
      .all();
  }

  // ── POST care-log ──

  /** 그날 OWNER 기록을 만들어요. 이미 있으면(OWNER · SOS_NEIGHBOR) 건너뜀. 1 = 새로 생김, 0 = 이미 있었음. */
  async createLogIfAbsent(tx: Tx, spotId: number, userId: number, date: string): Promise<number> {
    return tx.orm.public.CareLog.createAndCount(
      [{ spotId, careDate: date, fedByType: 'OWNER', fedByUserId: userId }],
      { onConflict: 'skip', conflictOn: ['spotId', 'careDate'] },
    );
  }

  // ── DELETE care-log ──

  /** 그 밥자리 · 그날 COMPLETED SOS 중 가장 먼저 완료된 것. 없으면 null. (feeding_sos도 D 테이블) */
  async findFirstCompletedSos(
    tx: Tx,
    spotId: number,
    date: string,
  ): Promise<{ acceptedByUserId: number | null; completedAt: Date | null } | null> {
    return tx.orm.public.FeedingSos.where({ spotId, targetDate: date, status: 'COMPLETED' })
      .orderBy((s) => s.completedAt.asc())
      .select('acceptedByUserId', 'completedAt')
      .first();
  }

  /** 그날 OWNER 기록을 SOS 수락자의 SOS_NEIGHBOR 기록으로 바꿔요. 바뀐 행 수(0 또는 1). */
  async convertOwnerLogToNeighbor(
    tx: Tx,
    spotId: number,
    date: string,
    neighborUserId: number,
    fedAt: Date,
  ): Promise<number> {
    return tx.orm.public.CareLog.where({
      spotId,
      careDate: date,
      fedByType: 'OWNER',
    }).updateAndCount({
      fedByType: 'SOS_NEIGHBOR',
      fedByUserId: neighborUserId,
      fedAt,
    });
  }

  /** 그날 OWNER 기록만 지워요(SOS_NEIGHBOR는 남김). 지운 행 수(0 또는 1). */
  async deleteOwnerLog(tx: Tx, spotId: number, date: string): Promise<number> {
    return tx.orm.public.CareLog.where({
      spotId,
      careDate: date,
      fedByType: 'OWNER',
    }).deleteAndCount();
  }

  // ── PUT care-memo ──

  /** 그날 메모를 만들거나 내용만 바꿔요(UNIQUE spotId + memoDate). */
  async upsertMemo(
    tx: Tx,
    spotId: number,
    authorId: number,
    date: string,
    content: string,
  ): Promise<{ content: string }> {
    return tx.orm.public.CareMemo.upsert({
      create: { spotId, authorId, memoDate: date, content },
      update: { content },
      conflictOn: { spotId, memoDate: date },
    });
  }
}
