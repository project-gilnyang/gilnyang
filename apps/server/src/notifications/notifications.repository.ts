// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/notifications/notifications.repository.ts
// 🔨 상태: create 구현(2026-12-18), 조회·읽음·개수 구현(2026-12-19), 실제 DB 확인 전(미검증)
// 🔗 협력 및 연결 — notifications.service.ts, database/prisma.service.ts.
// 📚 근거 — 01 §6.5, ERD 15) notifications.
// ══════════════════════════════════════════════════════════════
//
// 🧭 왜 tx를 받지 않나요?
//    notify는 afterCommit 안(= 커밋이 끝난 뒤)에서 불리므로, 이미 닫힌 트랜잭션을 쓰지 않고
//    일반 연결(this.prisma.db)에서 새 짧은 트랜잭션을 열어요. create가 그래요(받는 사람 잠금 + 저장, 01 §6.5·§6.7).

import { Injectable } from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import type { NotifyInput } from './notification.types.js';

export interface NotificationRecord {
  id: number;
  type: string;
  title: string;
  targetName: string;
  targetType: string | null;
  targetId: number | null;
  isRead: boolean;
  createdAt: Date;
}

@Injectable()
export class NotificationsRepository {
  //DB 데이터를 사용하므로 prisma 주입 받기
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 알림함에 한 건 저장해요. 받는 사람이 탈퇴했으면 저장하지 않고 false를 돌려줘요(저장하면 true).
   * isRead(false)·createdAt(now)은 DB 기본값에 맡겨요.
   *
   * 🔒 왜 users 행을 잠그나요? (PR #125 E의 동시성 검토, 정책 01 §6.7 "알림은 탈퇴 시 삭제")
   *   afterCommit의 notify와 같은 사람의 탈퇴가 겹치면, 탈퇴가 알림을 지운 "뒤에" 알림이 저장돼 남을 수 있어요.
   *   받는 사람의 users 행을 FOR SHARE로 잠근 채 상태를 확인하고 저장하면 세 경우 모두 안전해요.
   *     · 탈퇴가 users를 바꾸는 중(아직 커밋 전)  → 잠금이 커밋까지 기다렸다가 WITHDRAWN을 보고 저장하지 않아요
   *     · 탈퇴가 이미 커밋됨                      → WITHDRAWN을 보고 저장하지 않아요
   *     · 이쪽 잠금이 먼저                        → 탈퇴의 users 수정이 기다렸다가, 그 뒤 notifications 삭제가 이 알림도 지워요
   *   ⚠️ 이 보장은 탈퇴 트랜잭션이 정책 §6.7 순서(users 익명화 먼저 → notifications 삭제는 마지막)를 지킬 때만 성립해요.
   *
   * 없는 사용자 id는 건너뛰지 않아요. 그대로 저장을 시도해서 외래키 오류가 나게 둬요(호출하는 쪽의 버그를 알 수 있게).
   * 정지(SUSPENDED) 사용자는 여기서 거르지 않아요(정책 01 §7.2는 호출하는 쪽의 몫).
   */
  // NotifyInput에 포함된 타입 및 값을 그대로 사용
  async create(input: NotifyInput): Promise<boolean> {
    return this.prisma.db.transaction(async (tx) => {
      const recipient = await tx.orm.public.User.where({ id: input.userId })
        .select('status')
        .forShare()
        .first();
      if (recipient?.status === 'WITHDRAWN') {
        return false;
      }

      await tx.orm.public.Notification.create({
        userId: input.userId,
        type: input.type,
        title: input.title,
        targetName: input.targetName,
        targetType: input.targetType,
        targetId: input.targetId,
      });
      return true;
    });
  }

  //페이지네이션으로 데이터 불러오기, limit + 1 개를 돌려줌
  async findByUser(
    userId: number,
    params: { cursor?: number; limit: number },
  ): Promise<NotificationRecord[]> {
    let query = this.prisma.db.orm.public.Notification.where({ userId });

    if (params.cursor !== undefined) {
      const cursor = params.cursor;
      query = query.where((n) => n.id.lt(cursor));
    }

    return query
      .orderBy((o) => o.id.desc())
      .limit(params.limit + 1)
      .all();
  }

  async markRead(userId: number, id: number): Promise<number> {
    const updatedCount = await this.prisma.db.orm.public.Notification.where({
      userId,
      id,
    }).updateAndCount({ isRead: true });
    return updatedCount;
  }

  //조건에 맞는 데이터 행의 숫자를 카운트하는 메서드 aggregate((agg)=>())
  async countUnread(userId: number): Promise<number> {
    const result = await this.prisma.db.orm.public.Notification.where({
      userId,
      isRead: false,
    }).aggregate((agg) => ({ count: agg.count() }));
    return result.count;
  }

  /**
   * 안 읽은 공지 수. **내가 가입한 시각 이후에 올라온 공지만** 세요(사용자 결정, 정책 01 §6.5의 제안을 따름).
   * 공지 목록에는 예전 공지도 보이지만, 새로 가입한 사람에게 예전 공지가 전부 "안 읽음"으로 잡혀
   * 빨간 점이 계속 떠 있는 일을 막으려는 거예요. 가입 시각은 같은 시각의 공지까지 포함해요(>=).
   * 삭제된 공지와 내가 이미 읽은 공지는 제외해요.
   */
  async countUnreadNotices(userId: number): Promise<number> {
    const user = await this.prisma.db.orm.public.User.where({ id: userId })
      .select('createdAt')
      .first();
    if (!user) return 0; // 가드를 지난 사용자라 거의 없는 경우예요. 공지를 세지 않고 0으로 둬요.

    const result = await this.prisma.db.orm.public.Notice.where((n) => n.deletedAt.isNull())
      .where((n) => n.createdAt.gte(user.createdAt))
      .where((n) => n.reads.none((r) => r.userId.eq(userId)))
      .aggregate((agg) => ({ count: agg.count() }));

    return result.count;
  }
}
