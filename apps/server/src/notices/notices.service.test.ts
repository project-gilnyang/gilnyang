// 👤 담당: E — NoticeService.removeReadsByUser 단위 테스트 (저장소는 가짜)
// 실제 삭제 범위(그 사용자 행만)는 test/e-invite-consume.itest.test.ts에서 DB로 확인해요.
import { describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { NoticesRepository } from './notices.repository.js';
import { NoticeService } from './notices.service.js';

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
