// 👤 담당: E — 사용자 공지 (05 §6.5) 및 탈퇴 계약 (00 §6.5)
import { toKst } from '@gilnyang/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { GetNoticeResponseDto } from './dto/get-notices-id.dto.js';
import type { GetNoticesQueryDto, GetNoticesResponseDto } from './dto/get-notices.dto.js';
import { NoticesRepository } from './notices.repository.js';

@Injectable()
export class NoticeService {
  constructor(private readonly noticesRepository: NoticesRepository) {}

  async list(
    userId: number,
    { cursor, limit = 20 }: GetNoticesQueryDto,
  ): Promise<GetNoticesResponseDto> {
    const rows = await this.noticesRepository.list(userId, cursor, limit);
    const items = rows.slice(0, limit).map(({ id, title, createdAt, isRead }) => ({
      id,
      title,
      isRead,
      createdAt: toKst(createdAt).format(),
    }));
    return { items, nextCursor: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
  }

  async detail(userId: number, id: number): Promise<GetNoticeResponseDto> {
    const row = await this.noticesRepository.findAndMarkRead(userId, id);
    if (!row) throw new NotFoundException();
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      createdAt: toKst(row.createdAt).format(),
    };
  }

  /** A의 탈퇴 트랜잭션에서 해당 사용자의 읽음 기록만 삭제해요. */
  async removeReadsByUser(tx: Tx, userId: number): Promise<void> {
    await this.noticesRepository.removeReadsByUser(tx, userId);
  }
}
