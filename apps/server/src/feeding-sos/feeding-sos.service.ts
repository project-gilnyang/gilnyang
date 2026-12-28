// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.service.ts
// 🔨 상태: closeActiveBySpot·closeActiveByRequester·reopenByAcceptor·getSpotSosView 구현(2026-12-17) · 알림(afterCommit+notify) 연결(2026-12-20) · API 7개 구현(2026-12-21) · Cron ② 만료 · 알림 구현(2026-12-21) · 밥자리 삭제 · 운영 조치 마감 SOS를 3km 안 이웃에게도 공개(2026-12-22, Figma). · 상세 응답에 밥자리 카드(state · 구+동 · 요청자만 주소 · 좌표 · 첫 사진) · 수락자 닉네임 추가(2026-12-22, Figma) · 상세 주소를 이웃 · 수락자에게도 공개(2026-12-22, Figma ⑰). · Cron ① 시간대 지남 알림(notifyTimePassed) 구현(2026-12-23) · SOS 작성 시 3km 안 수호집사에게 SOS_CREATED 알림 · Cron ① 제목을 Figma 확정 문구로(2026-12-23) · 작성 · 수락 · 완료 취소에서 요청자 상태를 트랜잭션 안에서 다시 확인(운영자 정지 경합, 2026-12-28).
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

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  DISTANCE,
  ERROR_CODE,
  ERROR_DEFINITIONS,
  SOS_TIME_SLOT_HOURS,
  nowKst,
  toKst,
  todayKst,
} from '@gilnyang/shared';

import type {
  SosCloseReason,
  SosDetail,
  SosSpotState,
  SosTimeSlot,
  SpotSosViewResult,
} from './feeding-sos.types.js';
import {
  type ChangedSos,
  type ClosedSos,
  FeedingSosRepository,
  type SosRow,
} from './feeding-sos.repository.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import { decideSpotSosView } from './spot-sos-view.js';
import { NotificationService } from '../notifications/notifications.service.js';
import type { NotificationType } from '../notifications/notification.types.js';
import { afterCommit } from '../common/transaction/after-commit.js';
import { PrismaService } from '../database/prisma.service.js';
import { SpotCoreService } from '../feeding-spots/spot-core.service.js';
import { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import { ImageUrlService } from '../uploads/image-url.service.js';

/** 수락자 동작(포기 · 완료 · 완료 취소)이 0행이었을 때 이유를 가릴 때 써요. */
type AcceptorAction = 'GIVE_UP' | 'COMPLETE' | 'CANCEL_COMPLETE';

/** Cron ①이 알리는 시간대. EVENING은 자정에 Cron ②가 만료로, ANY는 끝 시각이 없어 빼요 (정책 04 §10.1). */
const TIME_PASSED_SLOTS = ['MORNING', 'AFTERNOON'] as const satisfies readonly SosTimeSlot[];

@Injectable()
export class SosService {
  private readonly logger = new Logger(SosService.name);

  constructor(
    private readonly feedingSosRepository: FeedingSosRepository,
    private readonly notificationService: NotificationService,
    private readonly prismaService: PrismaService,
    private readonly spotCoreService: SpotCoreService,
    private readonly neighborhoodService: NeighborhoodService,
    private readonly imageUrlService: ImageUrlService,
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
      throw new NotFoundException();
    }

    return decideSpotSosView(viewer.id, spot, activeSos, completedToday);
  }

  // ── SOS API (정책 04 §6.6 ~ §6.11) ──

  /**
   * SOS 작성. (POST /feeding-spots/:spotId/sos)
   * - 대상일: 오늘(KST) ~ 다음 주 일요일, 아니면 400 SOS_DATE_OUT_OF_RANGE
   * - 오늘이면 이미 끝난 시간대는 400 TIME_SLOT_PASSED (ANY는 자정까지 열려 있음)
   * - 내 밥자리가 아니거나 삭제됐으면 404, 운영자 숨김이면 403
   * - 밥자리당 활성 SOS 1개: 있으면 409 SOS_ALREADY_ACTIVE
   * - 밥자리 행을 잠그고 확인하므로 연타해도 1개만 생겨요.
   * - 트랜잭션 안에서 요청자 상태를 다시 봐요: 정지 403 USER_SUSPENDED (운영자 정지와 겹칠 때)
   */
  async create(
    userId: number,
    spotId: number,
    input: { targetDate: string; timeSlot: SosTimeSlot; memo: string },
  ): Promise<SosDetail> {
    const now = nowKst();
    const today = now.format('YYYY-MM-DD');
    const lastDay = now.startOf('isoWeek').add(13, 'day').format('YYYY-MM-DD');
    if (input.targetDate < today || input.targetDate > lastDay) {
      throw new BadRequestException({
        code: ERROR_CODE.SOS_DATE_OUT_OF_RANGE,
        message: ERROR_DEFINITIONS.SOS_DATE_OUT_OF_RANGE.message,
      });
    }
    if (input.targetDate === today && input.timeSlot !== 'ANY') {
      if (now.hour() >= SOS_TIME_SLOT_HOURS[input.timeSlot].end) {
        throw new BadRequestException({
          code: ERROR_CODE.TIME_SLOT_PASSED,
          message: ERROR_DEFINITIONS.TIME_SLOT_PASSED.message,
        });
      }
    }

    return this.prismaService.db.transaction(async (tx: Tx) => {
      await this.assertActiveUser(tx, userId);
      const spot = await this.feedingSosRepository.lockSpot(tx, spotId);
      if (spot === null || spot.authorId !== userId || spot.deletedAt !== null) {
        throw new NotFoundException();
      }
      if (spot.isHiddenByAdmin) {
        throw new ForbiddenException();
      }
      if (await this.feedingSosRepository.hasActiveSos(tx, spotId)) {
        throw new ConflictException({
          code: ERROR_CODE.SOS_ALREADY_ACTIVE,
          message: ERROR_DEFINITIONS.SOS_ALREADY_ACTIVE.message,
        });
      }

      const sosId = await this.feedingSosRepository.createSos(tx, {
        spotId,
        requesterId: userId,
        targetDate: input.targetDate,
        timeSlot: input.timeSlot,
        memo: input.memo,
      });
      // 밥자리 3km 안 수호집사(요청자 제외)에게 SOS_CREATED (정책 04 §6.6, 2026-12-23 팀 결정).
      // 받는 사람 찾기도 커밋 뒤에 해요: 트랜잭션을 짧게 두고, 조회 · 알림이 실패해도 SOS 작성은 그대로 성공.
      // 0명이면 아무것도 보내지 않아요(작성자에게 따로 알리지 않음).
      afterCommit(tx, async () => {
        const guardianIds = await this.neighborhoodService.findGuardianIdsWithin(
          spot.lat,
          spot.lng,
          DISTANCE.activityRadiusKm,
          { excludeUserId: userId },
        );
        for (const guardianId of guardianIds) {
          // 한 사람 저장이 실패해도 나머지에게는 보내요
          try {
            await this.notificationService.notify({
              userId: guardianId,
              type: 'SOS_CREATED',
              title: '🚨 근처 밥자리에 급식 SOS가 열렸어요',
              targetType: 'SOS',
              targetId: sosId,
              targetName: spot.alias,
            });
          } catch (error) {
            this.logger.error(
              `SOS_CREATED notify failed (sos ${sosId}, user ${guardianId}): ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
          }
        }
      });
      return this.readDetail(tx, sosId, userId);
    });
  }

  /**
   * SOS 상세. (GET /feeding-sos/:sosId, 정책 04 §6.11)
   * - 요청자: 항상
   * - 밥자리 삭제 · 운영자 조치로 마감: 수락자 · 밥자리 3km 안 수호집사 (㊱ · ㊱-1, Figma, 2026-12-22)
   * - 만료 · 요청자 마감: 요청자만, 그 밖은 404 (㉟)
   * - 수락자: 대상일 자정 전이면 3km 밖이어도 (D의 예외)
   * - 그 밖: C canView를 통과해야 해요. 아니면 404
   */
  async getDetail(user: RequestUser, sosId: number): Promise<SosDetail> {
    return this.prismaService.db.transaction(async (tx: Tx) => {
      const sos = await this.feedingSosRepository.findSosById(tx, sosId);
      if (sos === null || !(await this.canSeeDetail(tx, user, sos))) {
        throw new NotFoundException();
      }
      return this.toDetail(tx, sos, user.id);
    });
  }

  /**
   * 요청자 마감. (POST /feeding-sos/:sosId/close, 정책 04 §6.7)
   * - 화면이 알던 상태(expectedStatus)와 다르면 409 STATE_CHANGED
   * - 수락자가 있었으면 SOS_CLOSED (공유 함수와 같은 알림)
   */
  async close(
    userId: number,
    sosId: number,
    expectedStatus: 'OPEN' | 'ACCEPTED',
  ): Promise<SosDetail> {
    return this.prismaService.db.transaction(async (tx: Tx) => {
      const closed = await this.feedingSosRepository.closeByRequester(
        tx,
        sosId,
        userId,
        expectedStatus,
      );
      if (closed.length === 0) {
        const sos = await this.feedingSosRepository.findSosById(tx, sosId);
        if (sos === null || sos.requesterId !== userId) {
          throw new NotFoundException();
        }
        // 연타: 이미 내가 마감했으면 지금 상태를 그대로 돌려줘요.
        if (sos.status !== 'CLOSED' || sos.closeReason !== 'OWNER_CLOSED') {
          throw new ConflictException({
            code: ERROR_CODE.STATE_CHANGED,
            message: ERROR_DEFINITIONS.STATE_CHANGED.message,
          });
        }
        return this.toDetail(tx, sos, userId);
      }
      await this.notifyClosedAcceptors(tx, closed);
      return this.readDetail(tx, sosId, userId);
    });
  }

  /**
   * 이웃 수락. (POST /feeding-sos/:sosId/accept, 정책 04 §6.8)
   * - 본인 SOS는 403, canView를 통과하지 못하면 404
   * - 트랜잭션 안에서 수락자 상태를 다시 봐요: 정지 403 USER_SUSPENDED (운영자 정지와 겹칠 때)
   * - UPDATE ... WHERE status = 'OPEN' 한 번으로 정해서, 동시에 눌러도 한 명만 성공
   * - 남이 먼저 수락: 409 ALREADY_ACCEPTED + sos { id, status } (㉑)
   * - 마감 · 만료 · 자정 지남: 400 SOS_ENDED, 밥자리 삭제로 마감: 400 SOS_SPOT_DELETED (㉑-1)
   */
  async accept(user: RequestUser, sosId: number): Promise<SosDetail> {
    const today = todayKst();
    return this.prismaService.db.transaction(async (tx: Tx) => {
      await this.assertActiveUser(tx, user.id);
      const sos = await this.feedingSosRepository.findSosById(tx, sosId);
      if (sos === null) {
        throw new NotFoundException();
      }
      if (sos.requesterId === user.id) {
        throw new ForbiddenException();
      }
      if (sos.status === 'OPEN') {
        const spot = await this.feedingSosRepository.findSpot(tx, sos.spotId);
        if (spot === null || !(await this.spotCoreService.canView(user, spot))) {
          throw new NotFoundException();
        }
      }

      const [accepted] = await this.feedingSosRepository.acceptOpen(tx, sosId, user.id, today);
      if (accepted) {
        await this.notifyRequester(tx, accepted, 'SOS_ACCEPTED', '🍚 급식 SOS를 수락했어요');
        return this.readDetail(tx, sosId, user.id);
      }

      const latest = await this.readSosOrThrow(tx, sosId);
      if (latest.status === 'ACCEPTED' && latest.acceptedByUserId === user.id) {
        return this.toDetail(tx, latest, user.id); // 연타: 이미 내가 수락함
      }
      if (latest.status === 'ACCEPTED' && latest.targetDate >= today) {
        throw new ConflictException({
          code: ERROR_CODE.ALREADY_ACCEPTED,
          sos: { id: latest.id, status: latest.status },
        });
      }
      throw this.endedError(latest);
    });
  }

  /**
   * 인계 포기. (POST /feeding-sos/:sosId/give-up, 정책 04 §6.9)
   * - 내가 수락한 ACCEPTED만, 대상일 자정 전까지 → OPEN
   * - 요청자에게만 SOS_REOPENED (주변 이웃에게 다시 알리지 않음)
   */
  async giveUp(userId: number, sosId: number): Promise<SosDetail> {
    const today = todayKst();
    return this.prismaService.db.transaction(async (tx: Tx) => {
      const [reopened] = await this.feedingSosRepository.giveUp(tx, sosId, userId, today);
      if (!reopened) {
        const latest = await this.readSosOrThrow(tx, sosId);
        throw this.acceptorActionError(latest, userId, today, 'GIVE_UP');
      }
      await this.notifyRequester(tx, reopened, 'SOS_REOPENED', '🚨 급식 SOS가 다시 열렸어요');
      return this.readDetail(tx, sosId, userId);
    });
  }

  /**
   * 급식 완료. (POST /feeding-sos/:sosId/complete, 정책 04 §6.9 · §6.10)
   * - 내가 수락한 ACCEPTED만, 대상일 당일에만 → COMPLETED (모달 없음)
   * - 그날 급식 기록이 없을 때만 SOS_NEIGHBOR 기록 + C 누적 급식 수 +1 (OWNER 기록이 있으면 그대로)
   * - 밥자리 행을 먼저 잠가서, 작성자의 급식 기록 해제와 동시에 돌지 않아요.
   */
  async complete(userId: number, sosId: number): Promise<SosDetail> {
    const today = todayKst();
    return this.prismaService.db.transaction(async (tx: Tx) => {
      const sos = await this.readSosOrThrow(tx, sosId);
      await this.feedingSosRepository.lockSpot(tx, sos.spotId);

      const [completed] = await this.feedingSosRepository.complete(tx, sosId, userId, today);
      if (!completed) {
        const latest = await this.readSosOrThrow(tx, sosId);
        if (latest.status === 'COMPLETED' && latest.acceptedByUserId === userId) {
          return this.toDetail(tx, latest, userId); // 연타: 이미 내가 완료함
        }
        throw this.acceptorActionError(latest, userId, today, 'COMPLETE');
      }

      const created = await this.feedingSosRepository.createNeighborLogIfAbsent(
        tx,
        completed.spotId,
        userId,
        today,
      );
      if (created === 1) {
        await this.spotCoreService.changeFeedCount(tx, completed.spotId, 1);
      }
      await this.notifyRequester(tx, completed, 'SOS_COMPLETED', '✅ 급식이 완료됐어요');
      return this.readDetail(tx, sosId, userId);
    });
  }

  /**
   * 완료 취소. (POST /feeding-sos/:sosId/cancel-complete, 정책 04 §6.9)
   * - 내가 완료한 COMPLETED만, 대상일 자정 전까지 → ACCEPTED
   * - 같은 밥자리에 새 활성 SOS가 있으면 409 NEW_SOS_EXISTS (⑳-2)
   * - 트랜잭션 안에서 수락자 상태를 다시 봐요: 정지 403 USER_SUSPENDED (운영자 정지와 겹칠 때)
   * - 같은 날 다른 COMPLETED SOS가 없을 때만 SOS_NEIGHBOR 기록 삭제 + 누적 급식 수 -1 (OWNER 기록은 그대로)
   */
  async cancelComplete(userId: number, sosId: number): Promise<SosDetail> {
    const today = todayKst();
    return this.prismaService.db.transaction(async (tx: Tx) => {
      await this.assertActiveUser(tx, userId);
      const sos = await this.readSosOrThrow(tx, sosId);
      await this.feedingSosRepository.lockSpot(tx, sos.spotId);

      const isMyCompleted = sos.status === 'COMPLETED' && sos.acceptedByUserId === userId;
      if (isMyCompleted && (await this.feedingSosRepository.hasActiveSos(tx, sos.spotId))) {
        throw new ConflictException({
          code: ERROR_CODE.NEW_SOS_EXISTS,
          message: ERROR_DEFINITIONS.NEW_SOS_EXISTS.message,
        });
      }

      const [cancelled] = await this.feedingSosRepository.cancelComplete(tx, sosId, userId, today);
      if (!cancelled) {
        const latest = await this.readSosOrThrow(tx, sosId);
        if (latest.status === 'ACCEPTED' && latest.acceptedByUserId === userId) {
          return this.toDetail(tx, latest, userId); // 연타: 이미 내가 취소함
        }
        throw this.acceptorActionError(latest, userId, today, 'CANCEL_COMPLETE');
      }

      const stillCompleted = await this.feedingSosRepository.hasCompletedSosOn(
        tx,
        cancelled.spotId,
        sos.targetDate,
      );
      if (!stillCompleted) {
        const deleted = await this.feedingSosRepository.deleteNeighborLog(
          tx,
          cancelled.spotId,
          sos.targetDate,
        );
        if (deleted === 1) {
          await this.spotCoreService.changeFeedCount(tx, cancelled.spotId, -1);
        }
      }
      await this.notifyRequester(tx, cancelled, 'SOS_CORRECTED', '🔄 급식 완료 기록이 정정됐어요');
      return this.readDetail(tx, sosId, userId);
    });
  }

  // ── SOS API 도우미 ──

  /** 정책 04 §6.11 표대로 이 사람이 상세를 볼 수 있는지 정해요. */
  private async canSeeDetail(tx: Tx, user: RequestUser, sos: SosRow): Promise<boolean> {
    if (sos.requesterId === user.id) return true;
    const isAcceptor = sos.acceptedByUserId === user.id;
    if (sos.status === 'CLOSED') {
      const byDeleteOrAdmin =
        sos.closeReason === 'SPOT_DELETED' || sos.closeReason === 'ADMIN_ACTION';
      if (!byDeleteOrAdmin) return false;
      if (isAcceptor) return true;
      return this.isNearbyGuardian(tx, user, sos.spotId);
    }
    if (sos.status === 'EXPIRED') return false;

    if (isAcceptor && sos.targetDate >= todayKst()) return true;

    const spot = await this.feedingSosRepository.findSpot(tx, sos.spotId);
    return spot !== null && this.spotCoreService.canView(user, spot);
  }

  /**
   * 이 사람이 밥자리 좌표 3km 안에 활동 동네가 있는 수호집사인지 봐요.
   * 밥자리가 삭제 · 숨김이면 C canView는 거절하므로, 마감 안내(㊱ · ㊱-1)용으로 C의 3km 함수를 써요.
   * 주소를 직접 넣어 들어온 사람(3km 밖)은 그대로 404(㉟)예요.
   */
  private async isNearbyGuardian(tx: Tx, user: RequestUser, spotId: number): Promise<boolean> {
    const spot = await this.feedingSosRepository.findSpot(tx, spotId);
    if (spot === null) return false;
    const guardianIds = await this.neighborhoodService.findGuardianIdsWithin(
      spot.lat,
      spot.lng,
      DISTANCE.activityRadiusKm,
    );
    return guardianIds.includes(user.id);
  }

  /**
   * 트랜잭션 안에서 요청한 사람의 상태를 다시 확인해요. 정지면 403 USER_SUSPENDED, 탈퇴 · 없음은 401.
   * 가드 확인 뒤 운영자 정지가 끼어들어 정지된 사람의 SOS가 남는 경합을 막아요(작성 · 수락 · 완료 취소).
   * users 행을 잠그므로 밥자리 · SOS보다 먼저 불러요.
   */
  private async assertActiveUser(tx: Tx, userId: number): Promise<void> {
    const status = await this.feedingSosRepository.lockUserStatus(tx, userId);
    if (status === 'ACTIVE') return;
    if (status === 'SUSPENDED') {
      throw new ForbiddenException({ code: ERROR_CODE.USER_SUSPENDED });
    }
    throw new UnauthorizedException();
  }

  /** SOS를 읽어요. 없으면 404. */
  private async readSosOrThrow(tx: Tx, sosId: number): Promise<SosRow> {
    const sos = await this.feedingSosRepository.findSosById(tx, sosId);
    if (sos === null) {
      throw new NotFoundException();
    }
    return sos;
  }

  /** 마감 · 만료 · 자정이 지난 SOS의 오류 (㉑-1). 밥자리 삭제로 마감이면 문구가 달라요. */
  private endedError(sos: SosRow): BadRequestException {
    if (sos.status === 'CLOSED' && sos.closeReason === 'SPOT_DELETED') {
      return new BadRequestException({
        code: ERROR_CODE.SOS_SPOT_DELETED,
        message: ERROR_DEFINITIONS.SOS_SPOT_DELETED.message,
      });
    }
    return new BadRequestException({
      code: ERROR_CODE.SOS_ENDED,
      message: ERROR_DEFINITIONS.SOS_ENDED.message,
    });
  }

  /** 수락자 동작이 0행이었을 때 이유를 가려 오류를 만들어요. */
  private acceptorActionError(
    sos: SosRow,
    userId: number,
    today: string,
    action: AcceptorAction,
  ): Error {
    const ended = sos.status === 'CLOSED' || sos.status === 'EXPIRED' || sos.targetDate < today;
    if (ended) {
      return this.endedError(sos);
    }
    const isMyAccepted = sos.status === 'ACCEPTED' && sos.acceptedByUserId === userId;
    if (action === 'COMPLETE' && isMyAccepted && sos.targetDate > today) {
      return new BadRequestException({
        code: ERROR_CODE.SOS_NOT_TARGET_DATE,
        message: ERROR_DEFINITIONS.SOS_NOT_TARGET_DATE.message,
      });
    }
    // 내 수락이 아님 · 다른 화면에서 이미 상태가 바뀜
    return new ConflictException({
      code: ERROR_CODE.STATE_CHANGED,
      message: ERROR_DEFINITIONS.STATE_CHANGED.message,
    });
  }

  /** 요청자에게 알림 1개를 커밋 후로 예약해요. 아래 줄은 밥자리 별칭이에요. */
  private async notifyRequester(
    tx: Tx,
    sos: ChangedSos,
    type: NotificationType,
    title: string,
  ): Promise<void> {
    const [spot] = await this.feedingSosRepository.findSpotAliases(tx, [sos.spotId]);
    const targetName = spot?.alias ?? '';
    afterCommit(tx, () =>
      this.notificationService.notify({
        userId: sos.requesterId,
        type,
        title,
        targetType: 'SOS',
        targetId: sos.id,
        targetName,
      }),
    );
  }

  /** SOS를 다시 읽어 상세 모양으로 만들어요. */
  private async readDetail(tx: Tx, sosId: number, viewerId: number): Promise<SosDetail> {
    return this.toDetail(tx, await this.readSosOrThrow(tx, sosId), viewerId);
  }

  /**
   * SOS 한 건 → 상세 응답. 시각은 KST(+09:00)로.
   * - 밥자리 카드(Figma ⑦-1 · ⑰): 삭제됐거나(㊱) 운영자 숨김(㊱-1, 작성자 본인 제외)이면 이름 외 값은 null
   * - 상세 주소는 볼 수 있는 사람 모두에게. 급식하러 가야 해서 정책 03 §6.4의 예외예요(Figma ⑰, 2026-12-22)
   * - 수락자 닉네임: 수락자가 있으면 볼 수 있는 사람 모두에게 (⑧-2 · ⑱ · ⑲)
   * - 사진 서명(presign)은 S3에 요청을 보내지 않는 계산이라 트랜잭션 안에서 해요.
   */
  private async toDetail(tx: Tx, sos: SosRow, viewerId: number): Promise<SosDetail> {
    const spot = await this.feedingSosRepository.findSpotForDetail(tx, sos.spotId);
    const nickname = await this.feedingSosRepository.findNickname(tx, sos.requesterId);
    const viewerRole =
      sos.requesterId === viewerId
        ? 'REQUESTER'
        : sos.acceptedByUserId === viewerId
          ? 'ACCEPTOR'
          : 'NEIGHBOR';

    const isAuthor = spot !== null && spot.authorId === viewerId;
    const state: SosSpotState =
      spot === null || spot.deletedAt !== null
        ? 'DELETED'
        : spot.isHiddenByAdmin && !isAuthor
          ? 'HIDDEN'
          : 'VISIBLE';
    const visible = spot !== null && state === 'VISIBLE';
    const imageKey = visible
      ? await this.feedingSosRepository.findFirstSpotImageKey(tx, sos.spotId)
      : null;

    // 수락자 닉네임: ⑧-2(요청자) · ⑱(남이 수락한 걸 보는 이웃) · ⑲(수락자 본인) 모두 보여 줘요(Figma).
    const acceptorNickname =
      sos.acceptedByUserId === null
        ? null
        : ((await this.feedingSosRepository.findNickname(tx, sos.acceptedByUserId)) ?? '');

    return {
      id: sos.id,
      spot: {
        id: sos.spotId,
        alias: spot?.alias ?? '',
        state,
        regionName: visible ? spot.regionName : null,
        address: visible ? spot.address : null,
        lat: visible ? spot.lat : null,
        lng: visible ? spot.lng : null,
        imageUrl: imageKey === null ? null : await this.imageUrlService.sign(imageKey),
      },
      requesterNickname: nickname ?? '',
      acceptorNickname,
      targetDate: sos.targetDate,
      timeSlot: sos.timeSlot,
      memo: sos.memo,
      status: sos.status,
      closeReason: sos.closeReason,
      viewerRole,
      acceptedAt: sos.acceptedAt === null ? null : toKst(sos.acceptedAt).format(),
      completedAt: sos.completedAt === null ? null : toKst(sos.completedAt).format(),
      createdAt: toKst(sos.createdAt).format(),
    };
  }

  // ── Cron ②용 ──

  /**
   * Cron ②: 대상일(KST)이 지난 OPEN · ACCEPTED SOS를 EXPIRED로 (정책 04 §10.2)
   * - 요청자에게만 SOS_EXPIRED, 누르면 밥자리 상세 ⑥이라 대상은 SPOT
   * - 바뀐 행에만 보내므로 여러 번 돌아도 알림은 한 번씩만 가요.
   */
  /**
   * Cron ①: 오늘 SOS의 시간대가 지났는데 완료 소식이 없으면 알려요 (정책 04 §10.1 · 01 §6.5).
   * - MORNING은 12시, AFTERNOON은 18시부터. EVENING은 Cron ② 만료, ANY는 알리지 않아요.
   * - 그날 그 밥자리에 급식 기록이 있으면 알리지 않아요 (repository에서 빼요).
   * - 보내기 전에 time_slot_notified_at을 먼저 표시해서, 표시에 성공한 SOS만 한 번 알려요.
   * - 제목은 요청자 · 수락자 모두 Figma 확정 문구 `⏰ 급식 SOS 시간이 지났어요` (2026-12-23).
   * 알림을 보낸 SOS 수를 돌려줘요.
   */
  async notifyTimePassed(): Promise<number> {
    // 날짜와 시각을 같은 순간에서 읽어요 (자정 근처에 어긋나지 않게)
    const now = nowKst();
    const today = now.format('YYYY-MM-DD');
    const passedSlots = TIME_PASSED_SLOTS.filter(
      (slot) => now.hour() >= SOS_TIME_SLOT_HOURS[slot].end,
    );
    if (passedSlots.length === 0) return 0; // 12시 전에는 DB를 열지 않아요

    return this.prismaService.db.transaction(async (tx: Tx) => {
      const candidates = await this.feedingSosRepository.findTimePassedCandidates(
        tx,
        today,
        passedSlots,
      );
      if (candidates.length === 0) return 0;

      const spots = await this.feedingSosRepository.findSpotAliases(
        tx,
        candidates.map((sos) => sos.spotId),
      );
      const aliasBySpot = new Map(spots.map((spot) => [spot.id, spot.alias]));

      let notifiedCount = 0;
      for (const candidate of candidates) {
        const [marked] = await this.feedingSosRepository.markTimeSlotNotified(tx, candidate.id);
        if (!marked) continue; // 다른 회차가 이미 보냈거나, 그사이 완료 · 마감됨
        notifiedCount += 1;

        const targetName = aliasBySpot.get(marked.spotId) ?? '';
        afterCommit(tx, () =>
          this.notificationService.notify({
            userId: marked.requesterId,
            type: 'SOS_TIME_PASSED',
            title: '⏰ 급식 SOS 시간이 지났어요',
            targetType: 'SOS',
            targetId: marked.id,
            targetName,
          }),
        );
        const acceptorId = marked.acceptedByUserId;
        if (acceptorId !== null) {
          afterCommit(tx, () =>
            this.notificationService.notify({
              userId: acceptorId,
              type: 'SOS_TIME_PASSED',
              title: '⏰ 급식 SOS 시간이 지났어요',
              targetType: 'SOS',
              targetId: marked.id,
              targetName,
            }),
          );
        }
      }
      return notifiedCount;
    });
  }

  async expireOverdue(): Promise<number> {
    const today = todayKst();
    return this.prismaService.db.transaction(async (tx: Tx) => {
      const expired = await this.feedingSosRepository.expireOverdue(tx, today);
      if (expired.length === 0) return 0;

      const spots = await this.feedingSosRepository.findSpotAliases(
        tx,
        expired.map((sos) => sos.spotId),
      );
      const aliasBySpot = new Map(spots.map((spot) => [spot.id, spot.alias]));
      for (const sos of expired) {
        afterCommit(tx, () =>
          this.notificationService.notify({
            userId: sos.requesterId,
            type: 'SOS_EXPIRED',
            title: '⏰ 급식이 완료로 확인되지 않았어요',
            targetType: 'SPOT',
            targetId: sos.spotId,
            targetName: aliasBySpot.get(sos.spotId) ?? '',
          }),
        );
      }
      return expired.length;
    });
  }
}
