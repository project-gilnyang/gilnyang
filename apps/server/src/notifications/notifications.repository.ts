// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/notifications/notifications.repository.ts
// 🔨 상태: create 구현(2026-12-18), 조회·읽음·개수 구현(2026-12-19), 실제 DB 확인 전(미검증)
// 🔗 협력 및 연결 — notifications.service.ts, database/prisma.service.ts.
// 📚 근거 — 01 §6.5, ERD 15) notifications.
// ══════════════════════════════════════════════════════════════
//
// 🧭 왜 tx를 받지 않나요?
//    notify는 afterCommit 안(= 커밋이 끝난 뒤)에서 불리므로, 이미 닫힌 트랜잭션이 아니라
//    일반 연결(this.prisma.db)로 저장해요(01 §6.5).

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

  /** 알림함에 한 건 저장해요. isRead(false)·createdAt(now)은 DB 기본값에 맡겨요. */
  // NotifyInput에 포함된 타입 및 값을 그대로 사용
  async create(input: NotifyInput): Promise<void> {
    await this.prisma.db.orm.public.Notification.create({
      userId: input.userId,
      type: input.type,
      title: input.title,
      targetName: input.targetName,
      targetType: input.targetType,
      targetId: input.targetId,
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

  async countUnreadNotices(userId: number): Promise<number> {
    const result = await this.prisma.db.orm.public.Notice.where((n) => n.deletedAt.isNull())
      .where((n) => n.reads.none((r) => r.userId.eq(userId)))
      .aggregate((agg) => ({ count: agg.count() }));

    return result.count;
  }
}
