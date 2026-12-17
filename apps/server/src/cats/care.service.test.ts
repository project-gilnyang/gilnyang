import { describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import { CareService } from './care.service.js';
import type { CatsRepository } from './cats.repository.js';

describe('CareService', () => {
  it('removeAllByUser는 탈퇴 트랜잭션(tx)과 userId를 repository로 전달한다', async () => {
    const repository = {
      removeAllByUser: vi.fn().mockResolvedValue(undefined),
    } as unknown as CatsRepository;
    const service = new CareService(repository);
    const tx = {} as Tx;

    await service.removeAllByUser(tx, 42);
    expect(repository.removeAllByUser).toHaveBeenCalledWith(tx, 42);
  });

  it('addCare와 removeCare는 갱신된 careCount와 isCared를 반환한다', async () => {
    const repository = {
      addCare: vi.fn().mockResolvedValue({ careCount: 7, isCared: true }),
      removeCare: vi.fn().mockResolvedValue({ careCount: 6, isCared: false }),
    } as unknown as CatsRepository;
    const service = new CareService(repository);

    await expect(service.addCare(1, 101)).resolves.toEqual({ careCount: 7, isCared: true });
    await expect(service.removeCare(1, 101)).resolves.toEqual({ careCount: 6, isCared: false });
  });
});
