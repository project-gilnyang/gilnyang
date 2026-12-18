// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/care-logs/care-logs.service.ts
// 🔨 상태: removeTodayBySpot 구현(2026-12-17) · saveMemo(PUT care-memo) · createLog(POST care-log) · deleteLog(DELETE care-log) · getDayLogs(GET ?date) · getCalendar(GET calendar) 구현(2026-12-18).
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
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CareLogsRepository } from './care-logs.repository.js';
import { ERROR_CODE, nowKst, toKst, todayKst } from '@gilnyang/shared';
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
import { DeleteFeedingSpotsSpotIdCareLogQueryDto } from './dto/delete-feeding-spots-spotid-care-log.dto.js';
import { GetCareLogsQueryDto, GetCareLogsResponseDto } from './dto/get-care-logs-date.dto.js';
import { GetCareLogsCalendarResponseDto } from './dto/get-care-logs-calendar.dto.js';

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
      // 방금 만들었거나 이미 있었으니 보통 기록이 있어요. 응답은 "지금 DB 상태" 그대로예요.
      return this.readCareLog(tx, spotId, today);
    });
  }

  /**
   * 오늘(KST) 내 급식 기록을 해제해요. (정책 04 §6.3 · §6.5, DELETE /feeding-spots/:spotId/care-log)
   * - targetDate가 오늘이 아니면 400 DATE_CHANGED, 내 밥자리가 아니면 404 (createLog와 같아요)
   * - 기록이 없으면 그대로 { careLog: null } (연타 · 재시도에 안전)
   * - SOS_NEIGHBOR 기록은 작성자가 지울 수 없어요 → 409 STATE_CHANGED (화면에선 버튼이 비활성이라 오래된 화면에서만 생겨요)
   * - OWNER 기록인데 같은 날 COMPLETED SOS가 있으면: 지우지 않고 가장 먼저 완료된 SOS 수락자의
   *   SOS_NEIGHBOR 기록으로 바꿔요(fed_at = completed_at). 이웃이 실제로 급식했으니 누적 수는 그대로예요. (✅ 2026-12-17)
   * - 그 밖에는 OWNER 기록을 지우고, 실제로 지워졌을 때만 C의 누적 급식 수 -1 (같은 트랜잭션).
   * 행 잠금은 걸지 않아요: 지운 · 바꾼 행 수(0/1)로만 판단하니 동시 요청이어도 -1은 한 번뿐이에요.
   */
  async deleteLog(
    userId: number,
    spotId: number,
    dto: DeleteFeedingSpotsSpotIdCareLogQueryDto,
  ): Promise<CareLogResponseDto> {
    const today = todayKst();
    if (dto.targetDate !== today) {
      throw new BadRequestException({ code: ERROR_CODE.DATE_CHANGED });
    }
    return this.prismaService.db.transaction(async (tx: Tx) => {
      if ((await this.careLogsRepository.findMySpot(tx, userId, spotId)) === null) {
        throw new NotFoundException();
      }
      const log = await this.careLogsRepository.findLogBySpotAndDate(tx, spotId, today);
      if (log === null) {
        return { careLog: null };
      }
      if (log.fedByType === 'SOS_NEIGHBOR') {
        throw new ConflictException({ code: ERROR_CODE.STATE_CHANGED });
      }

      const sos = await this.careLogsRepository.findFirstCompletedSos(tx, spotId, today);
      if (sos?.acceptedByUserId != null && sos.completedAt != null) {
        await this.careLogsRepository.convertOwnerLogToNeighbor(
          tx,
          spotId,
          today,
          sos.acceptedByUserId,
          sos.completedAt,
        );
      } else {
        const deleted = await this.careLogsRepository.deleteOwnerLog(tx, spotId, today);
        if (deleted === 1) {
          await this.spotCoreService.changeFeedCount(tx, spotId, -1);
        }
      }
      // 바꿨으면 이웃 기록, 지웠으면 null. 동시에 다른 요청이 먼저 처리했어도 "지금 DB 상태"를 돌려줘요.
      return this.readCareLog(tx, spotId, today);
    });
  }

  /** 그날 기록을 읽어 응답 모양({ careLog })으로 바꿔요. fedAt은 KST(+09:00) 문자열. */
  private async readCareLog(tx: Tx, spotId: number, date: string): Promise<CareLogResponseDto> {
    const log = await this.careLogsRepository.findLogBySpotAndDate(tx, spotId, date);
    if (log === null) {
      return { careLog: null };
    }
    return { careLog: { type: log.fedByType, fedAt: toKst(log.fedAt).format() } };
  }

  /**
   * 그날(KST) 내 밥자리 목록 · 급식 상태 · 메모. (정책 04 §6.2 · §8.4, GET /care-logs?date=)
   * - 과거 · 미래 날짜도 볼 수 있어서 DATE_CHANGED 검사는 없어요.
   * - "그날 존재했던" 밥자리: 생성일(KST) <= date 이고 (삭제 안 됨 또는 삭제일(KST) > date)
   *   → 정책 §6.2 SQL과 같은 조건을 서버에서 걸러요(한 사람의 밥자리 수는 적어요).
   * - hasEverCreatedSpot: 삭제 포함 한 번이라도 만들었나 (false면 화면 ㊶, true인데 0개면 ㊳-1)
   * - 순서는 생성 순(오래된 것 먼저). 운영자 숨김 밥자리도 작성자에게는 보여요.
   */
  async getDayLogs(userId: number, dto: GetCareLogsQueryDto): Promise<GetCareLogsResponseDto> {
    const date = dto.date;

    return this.prismaService.db.transaction(async (tx: Tx) => {
      const spots = await this.careLogsRepository.findAllMySpots(tx, userId);
      const hasEverCreatedSpot = spots.length > 0;

      const daySpots = spots.filter((spot) => {
        const created = toKst(spot.createdAt).format('YYYY-MM-DD');
        // deletedAt이 null이면 toKst(null)이 'Invalid Date'가 되니까, null인지 먼저 확인해요.
        const deleted = spot.deletedAt === null ? null : toKst(spot.deletedAt).format('YYYY-MM-DD');
        // 'YYYY-MM-DD' 문자열은 그대로 비교해도 날짜 순서와 같아요.
        return created <= date && (deleted === null || deleted > date);
      });

      // 0개면 더 조회할 게 없어요(빈 목록으로 .in([])을 부르지 않게).
      if (daySpots.length === 0) {
        return { date, hasEverCreatedSpot, spots: [] };
      }

      const spotIds = daySpots.map((spot) => spot.id);
      const logs = await this.careLogsRepository.findLogsBySpotsAndDate(tx, spotIds, date);
      const memos = await this.careLogsRepository.findMemosBySpotsAndDate(tx, spotIds, date);

      // spotId → 그날 기록 / 메모 (하루 · 밥자리당 1개라 겹치지 않아요)
      const logBySpot = new Map(logs.map((log) => [log.spotId, log]));
      const memoBySpot = new Map(memos.map((memo) => [memo.spotId, memo]));

      return {
        date,
        hasEverCreatedSpot,
        spots: daySpots.map((spot) => {
          const log = logBySpot.get(spot.id);
          const memo = memoBySpot.get(spot.id);
          return {
            spotId: spot.id,
            alias: spot.alias,
            isDeleted: spot.deletedAt !== null,
            careLog: log ? { type: log.fedByType, fedAt: toKst(log.fedAt).format() } : null,
            memo: memo ? { content: memo.content } : null,
          };
        }),
      };
    });
  }

  async getCalendar(userId: number): Promise<GetCareLogsCalendarResponseDto> {
    return this.prismaService.db.transaction(async (tx: Tx) => {
      const spots = await this.careLogsRepository.findAllMySpots(tx, userId);
      const firstSpot = spots[0];
      const baseDate = firstSpot ? firstSpot.createdAt : nowKst();
      const start = toKst(baseDate).startOf('isoWeek').format('YYYY-MM-DD');
      const end = nowKst().startOf('isoWeek').add(13, 'day').format('YYYY-MM-DD');

      if (spots.length === 0) {
        return { range: { start, end }, fedDates: [] };
      }

      const rows = await this.careLogsRepository.findLogDatesBySpotsBetween(
        tx,
        spots.map((s) => s.id),
        start,
        end,
      );
      const fedDates = [...new Set(rows.map((r) => r.careDate))].sort();
      return { range: { start, end }, fedDates };
    });
  }
}
