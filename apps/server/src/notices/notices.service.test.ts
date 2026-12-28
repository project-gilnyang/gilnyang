// 👤 담당: E — 사용자 공지 및 탈퇴 계약 단위 테스트 (저장소는 가짜)
// 실제 삭제 범위(그 사용자 행만)는 test/e-invite-consume.itest.test.ts에서 DB로 확인해요.
import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { NoticesRepository } from './notices.repository.js';
import { NoticeService } from './notices.service.js';

describe('사용자 공지', () => {
  const row = {
    id: 8,
    title: '공지',
    content: '<b>안내</b>',
    createdAt: new Date('2026-11-26T15:00:00Z'),
    isRead: false,
    authorEmail: 'private@example.invalid',
  };
  const item = { id: 8, title: '공지', createdAt: '2026-11-27T00:00:00+09:00' };

  it('기본 20건을 요청하고 마지막 묶음에는 다음 커서가 없다', async () => {
    const list = vi.fn().mockResolvedValue([row]);
    const service = new NoticeService({ list } as unknown as NoticesRepository);
    await expect(service.list(7, {})).resolves.toEqual({
      items: [{ ...item, isRead: false }],
      nextCursor: null,
    });
    expect(list).toHaveBeenCalledWith(7, undefined, 20);
  });

  it('한 건 더 있으면 실제로 반환한 마지막 ID를 커서로 내려준다', async () => {
    const list = vi.fn().mockResolvedValue([
      { ...row, isRead: true },
      { ...row, id: 5 },
    ]);
    const service = new NoticeService({ list } as unknown as NoticesRepository);
    await expect(service.list(7, { cursor: 10, limit: 1 })).resolves.toEqual({
      items: [{ ...item, isRead: true }],
      nextCursor: 8,
    });
    expect(list).toHaveBeenCalledWith(7, 10, 1);
  });

  it('현재 사용자의 읽음을 기록하고 작성자 없이 본문을 내려준다', async () => {
    const findAndMarkRead = vi.fn().mockResolvedValue(row);
    const service = new NoticeService({ findAndMarkRead } as unknown as NoticesRepository);
    await expect(service.detail(7, 8)).resolves.toEqual({ ...item, content: row.content });
    expect(findAndMarkRead).toHaveBeenCalledWith(7, 8);
  });

  it('삭제됐거나 없는 공지는 404다', async () => {
    const findAndMarkRead = vi.fn().mockResolvedValue(null);
    const service = new NoticeService({ findAndMarkRead } as unknown as NoticesRepository);
    await expect(service.detail(7, 8)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('NoticeService.removeReadsByUser', () => {
  const tx = {} as Tx;

  it('받은 tx와 userId로 저장소의 삭제를 부르고 값을 돌려주지 않는다', async () => {
    const repository = { removeReadsByUser: vi.fn().mockResolvedValue(3) };
    const service = new NoticeService(repository as unknown as NoticesRepository);

    await expect(service.removeReadsByUser(tx, 7)).resolves.toBeUndefined();
    expect(repository.removeReadsByUser).toHaveBeenCalledWith(tx, 7);
  });

  it('지울 행이 없어도 오류 없이 끝난다', async () => {
    const repository = { removeReadsByUser: vi.fn().mockResolvedValue(0) };
    const service = new NoticeService(repository as unknown as NoticesRepository);

    await expect(service.removeReadsByUser(tx, 7)).resolves.toBeUndefined();
  });
});
