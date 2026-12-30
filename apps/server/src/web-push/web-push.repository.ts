// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/web-push/web-push.repository.ts
// 🔨 상태: 구현(2026-12-30)
// 🔗 협력 및 연결 — web-push.controller.ts, web-push.module.ts, web-push.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// endpoint UPSERT; 로그아웃 시 해당 브라우저 구독 삭제.
// POST /api/v1/me/push-subscriptions | 가드 M, A, S | 웹 푸시 구독 (`endpoint` UPSERT)
// DELETE /api/v1/me/push-subscriptions | 가드 M, A | 구독 삭제
// PATCH /api/v1/me/push-setting | 가드 M, A, S | 알림 받기 켜기 · 끄기
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { Tx } from '../common/transaction/transaction.types.js';

@Injectable()
export class WebPushRepository {
  constructor(private readonly prisma: PrismaService) {}

  // DB에 알림 저장
  //프론트에서 body에 내용을 담아 서버로 요청을 보내면 DB에 저장할 수 있게 해준다
  async saveSubscription(
    tx: Tx,
    userId: number,
    subscription: { endpoint: string; p256dh: string; auth: string },
  ) {
    return tx.orm.public.WebPushSubscription.upsert({
      create: { userId, ...subscription },
      update: { userId, p256dh: subscription.p256dh, auth: subscription.auth },
      conflictOn: { endpoint: subscription.endpoint },
    });
  }

  async deleteSubscription(userId: number, endpoint: string) {
    return this.prisma.db.orm.public.WebPushSubscription.where({
      userId,
      endpoint,
    }).deleteAndCount();
  }

  async setPushEnabled(tx: Tx, userId: number, enabled: boolean) {
    return tx.orm.public.User.where({ id: userId }).updateAndCount({ pushEnabled: enabled });
  }
}
