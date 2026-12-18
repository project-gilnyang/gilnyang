// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/care-logs/care-logs.service.ts
// 🔨 상태: removeTodayBySpot 구현(2026-12-17) · saveMemo(PUT care-memo) · createLog(POST care-log) 구현(2026-12-18). DELETE care-log, GET calendar · ?date는 미구현.
// 🔗 협력 및 연결 — care-logs.controller.ts, care-logs.module.ts, care-logs.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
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
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CareLogsRepository } from './care-logs.repository.js';
import { ERROR_CODE, toKst, todayKst } from '@gilnyang/shared';
import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { SpotCoreService } from '../feeding-spots/spot-core.service.js';
import {
  PutFeedingSpotsSpotIdCareMemoDto,
  PutFeedingSpotsSpotIdCareMemoResponseDto,
} from './dto/put-feeding-spots-spotid-care-memo.dto.js';
import {
  CareLogResponseDto,
  PostFeedingSpotsSpotIdCareLogDto,
} from './dto/post-feeding-spots-spotid-care-log.dto.js';

/** removeTodayBySpot의 결과. C가 누적 급식 수를 줄일지(-1) 판단할 때 써요(정책 04 §9.1). */
export interface RemoveTodayResult {
  /** 오늘 급식 기록(care_logs)이 실제로 지워졌으면 true */
  removedLog: boolean;
}

// @Injectable(): NestJS가 이 클래스를 하나만 만들어 두고, 필요한 곳(생성자)에 넣어 줘요.
// 클래스 이름은 정책 문서의 이름(CareLogService)을 그대로 써요. 파일 이름과 달라도 괜찮아요.
@Injectable()
export class CareLogService {
  constructor(
    private readonly careLogsRepository: CareLogsRepository,
    private readonly prismaService: PrismaService,
    private readonly spotCoreService: SpotCoreService,
  ) {}

  /**
   * 밥자리의 오늘(KST) 급식 기록과 돌봄 메모를 지워요. (정책 04 §9.1)
   * 부르는 곳: C 밥자리 삭제 · softDeleteAllByAuthor (같은 트랜잭션 안에서)
   * 급식 기록을 지웠으면 removedLog: true → C가 누적 급식 수를 -1 해요.
   */
  async removeTodayBySpot(tx: Tx, spotId: number): Promise<RemoveTodayResult> {
    const today = todayKst();
    const deletedLogCount = await this.careLogsRepository.deleteLogBySpotAndDate(tx, spotId, today);
    await this.careLogsRepository.deleteMemoBySpotAndDate(tx, spotId, today);
    return { removedLog: deletedLogCount > 0 };
  }

  async saveMemo(
    userId: number,
    spotId: number,
    dto: PutFeedingSpotsSpotIdCareMemoDto,
  ): Promise<PutFeedingSpotsSpotIdCareMemoResponseDto> {
    const today = todayKst();
    if (dto.targetDate !== today) {
      throw new BadRequestException({ code: ERROR_CODE.DATE_CHANGED });
    }
    return this.prismaService.db.transaction(async (tx: Tx) => {
      if ((await this.careLogsRepository.findMySpot(tx, userId, spotId)) === null) {
        throw new NotFoundException();
      }
      if (dto.content.length === 0) {
        await this.careLogsRepository.deleteMemoBySpotAndDate(tx, spotId, today);
        return { memo: null };
      }
      const saved = await this.careLogsRepository.upsertMemo(
        tx,
        spotId,
        userId,
        today,
        dto.content,
      );
      return { memo: { content: saved.content } };
    });
  }

  /**
   * 오늘(KST) 급식 기록을 남겨요. (정책 04 §6.3 · §6.5, POST /feeding-spots/:spotId/care-log)
   * - targetDate가 오늘이 아니면 400 DATE_CHANGED (자정 엄격 차단)
   * - 내 밥자리가 아니거나 삭제됐으면 404 (있는지 숨김, 정책 06 §1.3)
   * - 하루 1개: 이미 기록이 있으면(연타 · 이웃 기록) 새로 만들지 않고 지금 기록을 돌려줘요.
   * - 기록이 "새로 생겼을 때만" C의 누적 급식 수를 +1 (같은 트랜잭션).
   * 행 잠금은 걸지 않아요: ON CONFLICT DO NOTHING이 동시 요청 중 하나만 1을 돌려줘서 +1도 한 번뿐이에요.
   */
  async createLog(
    userId: number,
    spotId: number,
    dto: PostFeedingSpotsSpotIdCareLogDto,
  ): Promise<CareLogResponseDto> {
    const today = todayKst();
    if (dto.targetDate !== today) {
      throw new BadRequestException({ code: ERROR_CODE.DATE_CHANGED });
    }
    return this.prismaService.db.transaction(async (tx: Tx) => {
      if ((await this.careLogsRepository.findMySpot(tx, userId, spotId)) === null) {
        throw new NotFoundException();
      }
      const created = await this.careLogsRepository.createLogIfAbsent(tx, spotId, userId, today);
      if (created === 1) {
        await this.spotCoreService.changeFeedCount(tx, spotId, 1);
      }
      const log = await this.careLogsRepository.findLogBySpotAndDate(tx, spotId, today);
      // 방금 만들었거나 이미 있었으니 null일 일은 없지만, 타입상 null도 응답 모양 그대로 돌려줘요.
      if (log === null) {
        return { careLog: null };
      }
      return { careLog: { type: log.fedByType, fedAt: toKst(log.fedAt).format() } };
    });
  }
}
