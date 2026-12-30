// 👤 담당: E — 가짜 저장소와 실제 afterCommit으로 A4의 커밋 경계를 확인해요.
import { Logger, NotFoundException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { enableAfterCommit } from '../../common/transaction/after-commit.js';
import type { Tx } from '../../common/transaction/transaction.types.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { NoticePushSender } from './notice-push.sender.js';
import type { AdminNoticesRepository } from './notices.repository.js';
import { AdminNoticesService } from './notices.service.js';

const input = { title: ' 공지 ', content: '\n<b>안내</b> ' };
const row = {
  id: 12,
  ...input,
  createdAt: new Date('2026-11-26T15:00:00Z'),
  createdByAdmin: { email: 'a@example.invalid' },
};

function setup(rollback = false) {
  const repository = {
    list: vi.fn().mockResolvedValue({ items: [row], totalCount: 21 }),
    find: vi.fn().mockResolvedValue(row),
    create: vi.fn().mockResolvedValue(row),
    update: vi.fn().mockResolvedValue(1),
    softDelete: vi.fn().mockResolvedValue(1),
  };
  const tx = {} as Tx;
  const order: string[] = [];
  const db = {
    async transaction(fn: (tx: Tx) => Promise<unknown>) {
      const result = await fn(tx);
      if (rollback) throw new Error('rollback');
      order.push('commit');
      return result;
    },
  };
  enableAfterCommit(db);
  const push = {
    sendNoticePush: vi.fn(async () => {
      order.push('push');
    }),
  };
  const service = new AdminNoticesService(
    { db } as unknown as PrismaService,
    repository as unknown as AdminNoticesRepository,
    push as unknown as NoticePushSender,
  );
  return { service, repository, tx, push, order };
}

describe('어드민 공지', () => {
  afterEach(() => vi.restoreAllMocks());

  it('목록에 제목·게시일·작성자 이메일을 내려주고 상세에만 본문을 더한다', async () => {
    const { service, repository } = setup();
    const item = {
      id: 12,
      title: input.title,
      createdAt: '2026-11-27T00:00:00+09:00',
      authorEmail: 'a@example.invalid',
    };
    await expect(service.list()).resolves.toEqual({ items: [item], totalCount: 21 });
    expect(repository.list).toHaveBeenCalledWith(1);
    await expect(service.detail(12)).resolves.toEqual({ ...item, content: input.content });
  });

  it('범위 밖 페이지도 실제 전체 건수를 유지한다', async () => {
    const { service, repository } = setup();
    repository.list.mockResolvedValue({ items: [], totalCount: 21 });
    await expect(service.list(3)).resolves.toEqual({ items: [], totalCount: 21 });
    expect(repository.list).toHaveBeenCalledWith(3);
  });

  it('인증된 작성자와 원문을 저장하고 커밋 후 한 번만 푸시를 요청한다', async () => {
    const { service, repository, push, tx, order } = setup();
    await expect(service.create(7, input)).resolves.toEqual({ id: 12 });
    expect(repository.create).toHaveBeenCalledWith(tx, 7, input.title, input.content);
    expect(order).toEqual(['commit', 'push']);
    expect(push.sendNoticePush).toHaveBeenCalledWith({ noticeId: 12, title: input.title });
  });

  it('롤백되면 푸시 요청도 버린다', async () => {
    const { service, push } = setup(true);
    await expect(service.create(7, input)).rejects.toThrow('rollback');
    expect(push.sendNoticePush).not.toHaveBeenCalled();
  });

  it('푸시가 실패해도 등록은 성공한다', async () => {
    const { service, push } = setup();
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    push.sendNoticePush.mockRejectedValueOnce(new Error('push failed'));
    await expect(service.create(7, input)).resolves.toEqual({ id: 12 });
    expect(log).toHaveBeenCalledOnce();
  });

  it('수정은 제목·본문만 변경하고 수정·삭제 모두 재알림이 없다', async () => {
    const { service, repository, push } = setup();
    await expect(service.update(12, input)).resolves.toEqual({ id: 12 });
    expect(repository.update).toHaveBeenCalledWith(12, input.title, input.content);
    await expect(service.remove(12)).resolves.toBeUndefined();
    expect(repository.softDelete).toHaveBeenCalledWith(12);
    expect(push.sendNoticePush).not.toHaveBeenCalled();
  });

  it('없거나 이미 삭제된 공지의 조회·수정·삭제는 404다', async () => {
    const { service, repository } = setup();
    repository.find.mockResolvedValue(null);
    repository.update.mockResolvedValue(0);
    repository.softDelete.mockResolvedValue(0);
    await expect(service.detail(12)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.update(12, input)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove(12)).rejects.toBeInstanceOf(NotFoundException);
  });
});
