// 👤 담당: E — 어드민 공지 (05 §7.2)
import { toKst } from '@gilnyang/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import { afterCommit } from '../../common/transaction/after-commit.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { GetAdminNoticeResponseDto } from './dto/get-notices-id.dto.js';
import type { AdminNoticeItemDto, GetAdminNoticesResponseDto } from './dto/get-notices.dto.js';
import type { PatchNoticeDto } from './dto/patch-notices-id.dto.js';
import type { NoticeIdResponseDto, PostNoticeDto } from './dto/post-notices.dto.js';
import { NoticePushSender } from './notice-push.sender.js';
import { AdminNoticesRepository } from './notices.repository.js';

function toItem(row: {
  id: number;
  title: string;
  createdAt: Date;
  createdByAdmin: { email: string } | null;
}): AdminNoticeItemDto {
  // Prisma의 include 결과 타입은 nullable이지만 notices의 작성자 FK는 필수예요.
  if (!row.createdByAdmin) throw new Error('공지 작성자 정보가 없습니다.');
  return {
    id: row.id,
    title: row.title,
    createdAt: toKst(row.createdAt).format(),
    authorEmail: row.createdByAdmin.email,
  };
}

@Injectable()
export class AdminNoticesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: AdminNoticesRepository,
    private readonly push: NoticePushSender,
  ) {}

  async list(page = 1): Promise<GetAdminNoticesResponseDto> {
    const { items, totalCount } = await this.repository.list(page);
    return { items: items.map(toItem), totalCount };
  }

  async detail(id: number): Promise<GetAdminNoticeResponseDto> {
    const row = await this.repository.find(id);
    if (!row) throw new NotFoundException();
    return { ...toItem(row), content: row.content };
  }

  create(adminId: number, { title, content }: PostNoticeDto): Promise<NoticeIdResponseDto> {
    return this.prisma.db.transaction(async (tx) => {
      const { id } = await this.repository.create(tx, adminId, title, content);
      afterCommit(tx, () => this.push.sendNoticePush({ noticeId: id, title }));
      return { id };
    });
  }

  async update(id: number, { title, content }: PatchNoticeDto): Promise<NoticeIdResponseDto> {
    if ((await this.repository.update(id, title, content)) === 0) throw new NotFoundException();
    return { id };
  }

  async remove(id: number): Promise<void> {
    if ((await this.repository.softDelete(id)) === 0) throw new NotFoundException();
  }
}
