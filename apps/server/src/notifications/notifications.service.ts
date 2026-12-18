// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/notifications/notifications.service.ts
// 🔨 상태: notify 구현(2026-12-18) — 알림함 저장만. 웹 푸시는 폴리싱 단계에 연결(미구현).
//          sendNoticePush · 알림함 조회/읽음 처리는 미구현이에요.
//          실제 DB INSERT는 아직 확인하지 않았어요(미검증).
// 🔗 협력 및 연결 — notification.types.ts, notifications.repository.ts, common/transaction/after-commit.ts.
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

import { Injectable } from '@nestjs/common';

import type { NotifyInput } from './notification.types.js';
import { NotificationsRepository } from './notifications.repository.js';

@Injectable()
export class NotificationService {
  constructor(private readonly notificationsRepository: NotificationsRepository) {}

  /** 알림함(notifications)에 저장해요. 웹 푸시는 보내지 않아요. */
  async notify(input: NotifyInput): Promise<void> {
    await this.notificationsRepository.create(input);
    // TODO(A 폴리싱 단계): 여기서 웹 푸시를 이어서 보냄(01 §6.5) 푸시 실패가 저장을 막지 않게 해요.
  }
}
