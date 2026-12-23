// 👤 담당: E — 사용자 상세의 잠금·삽입 순서와 가드 통과 후 상태 변경을 DB 없이 검사해요.
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service.js';
import { NoticesRepository } from './notices.repository.js';

function readQuery(row: unknown) {
  return {
    where: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    forShare: vi.fn().mockReturnThis(),
    first: vi.fn().mockResolvedValue(row),
  };
}

function setup() {
  const user = readQuery({ status: 'ACTIVE' });
  const notice = readQuery({ id: 8, title: '게시', content: '원문' });
  const insert = vi.fn().mockResolvedValue(1);
  const tx = {
    orm: { public: { User: user, Notice: notice, NoticeRead: { createAndCount: insert } } },
  };
  const db = { transaction: (callback: (client: typeof tx) => Promise<unknown>) => callback(tx) };
  const repository = new NoticesRepository({ db } as unknown as PrismaService);
  return { user, notice, insert, repository };
}

describe('공지 조회와 읽음 기록', () => {
  it('사용자와 게시 중인 공지를 잠근 뒤 복합 키 충돌은 무시하고 본문을 돌려준다', async () => {
    const { repository, user, notice, insert } = setup();
    insert.mockResolvedValueOnce(0);
    await expect(repository.findAndMarkRead(3, 8)).resolves.toMatchObject({
      id: 8,
      content: '원문',
    });
    expect(user.where).toHaveBeenCalledWith({ id: 3 });
    expect(user.forShare).toHaveBeenCalledBefore(notice.forShare);
    expect(notice.where).toHaveBeenCalledWith({ id: 8 });
    const isNull = vi.fn();
    notice.where.mock.calls[1][0]({ deletedAt: { isNull } });
    expect(isNull).toHaveBeenCalledOnce();
    expect(notice.forShare).toHaveBeenCalledBefore(insert);
    expect(insert).toHaveBeenCalledWith([{ userId: 3, noticeId: 8 }], {
      onConflict: 'skip',
      conflictOn: ['userId', 'noticeId'],
    });
  });

  it('삭제됐거나 없는 공지에는 읽음을 남기지 않는다', async () => {
    const { repository, notice, insert } = setup();
    notice.first.mockResolvedValue(null);
    await expect(repository.findAndMarkRead(3, 8)).resolves.toBeNull();
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([
    [null, UnauthorizedException],
    [{ status: 'WITHDRAWN' }, UnauthorizedException],
    [{ status: 'SUSPENDED' }, ForbiddenException],
  ] as const)('사용자 상태가 바뀌면 읽음 없이 거부한다 (%#)', async (row, error) => {
    const { repository, user, insert } = setup();
    user.first.mockResolvedValue(row);
    await expect(repository.findAndMarkRead(3, 8)).rejects.toBeInstanceOf(error);
    expect(insert).not.toHaveBeenCalled();
  });
});
