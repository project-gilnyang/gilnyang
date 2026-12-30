// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/notifications/notifications.service.ts
// 🔨 상태: notify 구현(2026-12-18) — 알림함 저장. 웹 푸시 발송 연결(2026-12-30, 브랜치 feat/web-push-send).
//          알림함 API용 list · markRead · getUnreadCount 구현(2026-12-19).
//          sendNoticePush(공지 웹 푸시만) 구현(2026-12-30). 실제 푸시 서버 전송은 아직 확인하지 않았어요(미검증).
// 🔗 협력 및 연결 — notification.types.ts, notifications.repository.ts, notification-push-payload.ts, web-push/web-push.service.ts, common/transaction/after-commit.ts.
// 📚 근거 — 01 §3.8, §6.5(NotificationService), 00 §6.5.
// ══════════════════════════════════════════════════════════════
//
// 🧭 쓰는 법 (알림을 보내는 쪽 — D·B·C·E)
//    1) 내 모듈에 imports: [NotificationsModule]을 넣어요(전역 모듈이 아니에요).
//    2) NotificationService를 생성자로 주입받아요.
//    3) 트랜잭션 안에서 바로 부르지 말고, 반드시 afterCommit 안에서 불러요.
//
//       await this.prisma.db.transaction(async (tx) => {
//         await this.repository.close(tx, sosId);
//         afterCommit(tx, () =>
//           this.notificationService.notify({
//             userId, type: 'SOS_CLOSED', title: '🍚 급식 SOS가 마감됐어요',
//             targetName: spotName, targetType: 'SOS', targetId: sosId,
//           }),
//         );
//       });
//
// 🧭 규칙
//    - notify는 afterCommit을 직접 부르지 않아요. 부르는 쪽이 afterCommit 안에서 불러요(01 §6.5).
//    - 알림 종류마다 보내는 곳은 한 곳이에요(01 §6.5 표). 같은 알림을 또 보내면 중복이에요.
//    - 저장에 실패하면(없는 userId·글자 수 초과 등) 오류를 그대로 던져요. afterCommit이 로그만 남기고
//      이미 커밋된 데이터는 건드리지 않아요. title(100자)·targetName(60자)은 자르지 않아요.

import { Injectable, Logger, NotFoundException } from '@nestjs/common';

import { toKst } from '@gilnyang/shared';

import { WebPushService } from '../web-push/web-push.service.js';
import type { GetNotificationsUnreadCountResponseDto } from './dto/get-notifications-unread-count.dto.js';
import type {
  GetNotificationsQueryDto,
  GetNotificationsResponseDto,
  NotificationItemDto,
} from './dto/get-notifications.dto.js';
import type { PatchNotificationsIdReadResponseDto } from './dto/patch-notifications-id-read.dto.js';
import type {
  NotificationTargetType,
  NotificationType,
  NotifyInput,
} from './notification.types.js';
import { buildActivityPushPayload, buildNoticePushPayload } from './notification-push-payload.js';
import { type NotificationRecord, NotificationsRepository } from './notifications.repository.js';

/** 알림 목록 한 번에 주는 개수의 기본값 (안부 탭과 같은 20, 최대 50은 DTO가 검사해요) */
const DEFAULT_LIMIT = 20;

@Injectable()
export class NotificationService {
  readonly #logger = new Logger(NotificationService.name);

  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly webPushService: WebPushService,
  ) {}

  /**
   * 알림함(notifications)에 저장하고, 저장했으면 웹 푸시도 이어서 보내요(알림을 켠 사용자만).
   * 받는 사람이 탈퇴했으면 조용히 건너뛰어요(정책 01 §6.7, PR #125 동시성 검토). 호출하는 쪽에는 알리지 않아요.
   * 호출하는 곳은 모두 afterCommit 안이라 건너뛰든 실패하든 이미 커밋된 작업은 되돌리지 않아요.
   */
  async notify(input: NotifyInput): Promise<void> {
    const saved = await this.notificationsRepository.create(input);
    if (!saved) {
      // 탈퇴자 건너뛰기는 정상 동작이라 디버그 수준으로만 남겨요.
      this.#logger.debug(
        `탈퇴한 사용자라 알림을 저장하지 않았어요 (userId=${input.userId}, type=${input.type})`,
      );
      return;
    }
    // 저장했을 때(saved === true)만 푸시를 보내요(탈퇴자는 푸시도 없어요). 푸시가 실패해도 저장은 이미 끝났어요.
    try {
      await this.webPushService.sendToUser(input.userId, buildActivityPushPayload(input));
    } catch (error) {
      this.#logger.error(
        `웹 푸시 발송에 실패했어요 (userId=${input.userId}, type=${input.type})`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * 공지 웹 푸시만 보내요(알림함에는 넣지 않아요, 정책 01 §6.5). E의 어드민 공지 `A4`가 afterCommit 안에서 불러요.
   * 알림을 켠 모든 활동 사용자에게 가며, 실패해도 공지 작성에는 영향이 없어요(로그만 남겨요).
   */
  async sendNoticePush(input: { noticeId: number; title: string }): Promise<void> {
    try {
      await this.webPushService.sendToAll(buildNoticePushPayload(input));
    } catch (error) {
      this.#logger.error(
        `공지 웹 푸시 발송에 실패했어요 (noticeId=${input.noticeId})`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /** 내 활동 알림 목록 (최신순, 커서). 리포지토리가 limit+1개를 주면 1개는 "다음 페이지가 있다"는 신호로만 써요. */
  async list(
    userId: number,
    query: GetNotificationsQueryDto,
  ): Promise<GetNotificationsResponseDto> {
    const limit = query.limit ?? DEFAULT_LIMIT;
    const rows = await this.notificationsRepository.findByUser(userId, {
      cursor: query.cursor,
      limit,
    });

    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit).map((row) => this.toItem(row));

    return {
      items,
      nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
    };
  }

  /**
   * 알림 한 건을 읽음으로 바꿔요. 이미 읽은 알림도 성공이에요.
   * 없는 알림과 남의 알림은 구분하지 않고 똑같이 404예요(남의 알림 존재 여부를 숨겨요).
   */
  async markRead(userId: number, id: number): Promise<PatchNotificationsIdReadResponseDto> {
    const updatedCount = await this.notificationsRepository.markRead(userId, id);
    if (updatedCount === 0) {
      throw new NotFoundException('알림을 찾을 수 없어요.');
    }
    return { id, isRead: true };
  }

  /** 빨간 점용 개수: 안 읽은 활동 알림 + 안 읽은 공지 (01 §6.5). */
  async getUnreadCount(userId: number): Promise<GetNotificationsUnreadCountResponseDto> {
    const [activityCount, noticeCount] = await Promise.all([
      this.notificationsRepository.countUnread(userId),
      this.notificationsRepository.countUnreadNotices(userId),
    ]);
    return { activityCount, noticeCount, totalCount: activityCount + noticeCount };
  }

  /** DB 행을 응답 모양으로 바꿔요.
   * type · targetType은 string이라 좁히고,
   * 시각은 KST ISO(+09:00)로 줘요. */
  private toItem(row: NotificationRecord): NotificationItemDto {
    return {
      id: row.id,
      type: row.type as NotificationType,
      title: row.title,
      targetName: row.targetName,
      targetType: row.targetType as NotificationTargetType | null,
      targetId: row.targetId,
      isRead: row.isRead,
      createdAt: toKst(row.createdAt).format(),
    };
  }
}
