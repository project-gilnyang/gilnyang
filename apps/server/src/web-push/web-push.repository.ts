// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/web-push/web-push.repository.ts
// 🔨 상태: 구현(2026-12-30) — 발송용 조회·만료 구독 삭제 추가(2026-12-30, 브랜치 feat/web-push-send).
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

/** 푸시를 보낼 때 필요한 구독 정보예요(`web-push` 라이브러리가 받는 모양의 재료). */
export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** 공지 푸시 대상을 한 번에 읽는 사용자 수예요(메모리를 일정하게 쓰려고 묶음으로 읽어요). */
export const PUSH_TARGET_BATCH_SIZE = 500;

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

  // ── 발송용 조회 ─────────────────────────────────────────────────────────
  // 푸시를 끈 사용자(push_enabled = FALSE)는 여기서 걸러져요. 구독 행은 그대로 남아 있어도 조회되지 않아요.

  /**
   * 한 사용자의 구독 목록. `push_enabled`가 꺼져 있거나 사용자가 없으면 빈 배열이에요.
   * 정지(SUSPENDED)·탈퇴(WITHDRAWN) 사용자도 빈 배열이에요(사용자 결정, 정책 미개정). 정지 중에는 앱을 쓸 수 없어서
   * 푸시를 눌러도 `/suspended`로만 가요. 알림함 저장은 그대로라 정지가 풀리면 알림함에서 볼 수 있어요.
   */
  async findTargetsByUser(userId: number): Promise<PushTarget[]> {
    const user = await this.prisma.db.orm.public.User.where({ id: userId })
      .select('pushEnabled', 'status')
      .first();
    if (!user?.pushEnabled || user.status !== 'ACTIVE') return [];

    return this.prisma.db.orm.public.WebPushSubscription.where({ userId })
      .select('endpoint', 'p256dh', 'auth')
      .all();
  }

  /**
   * 공지 푸시 대상: `push_enabled = TRUE`이고 `ACTIVE`인 사용자의 구독을 id 순서로 묶음씩 읽어요.
   * 정지(SUSPENDED)·탈퇴(WITHDRAWN) 사용자는 공지를 볼 수 없어서(정지는 `/suspended`로 보내요) 뺐어요.
   * `afterUserId`는 지난 묶음의 마지막 사용자 id예요(처음엔 0). 묶음이 비면 `lastUserId`가 null이에요.
   */
  async findNoticeTargetsBatch(
    afterUserId: number,
  ): Promise<{ targets: PushTarget[]; lastUserId: number | null }> {
    const users = await this.prisma.db.orm.public.User.where({
      pushEnabled: true,
      status: 'ACTIVE',
    })
      .where((u) => u.id.gt(afterUserId))
      .orderBy((o) => o.id.asc())
      .limit(PUSH_TARGET_BATCH_SIZE)
      .select('id')
      .all();

    const lastUser = users[users.length - 1];
    if (!lastUser) return { targets: [], lastUserId: null };

    const targets = await this.prisma.db.orm.public.WebPushSubscription.where((s) =>
      s.userId.in(users.map((u) => u.id)),
    )
      .select('endpoint', 'p256dh', 'auth')
      .all();
    return { targets, lastUserId: lastUser.id };
  }

  /** 푸시 서버가 "없는 구독"(410·404)이라고 한 구독을 지워요. 이미 없어도(0행) 괜찮아요. */
  async deleteByEndpoint(endpoint: string): Promise<number> {
    return this.prisma.db.orm.public.WebPushSubscription.where({ endpoint }).deleteAndCount();
  }
}
