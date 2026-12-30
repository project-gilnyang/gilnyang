// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 단위 테스트
// 📍 이 파일: apps/server/src/feeding-spots/spot-delete.service.test.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — spot-delete.service.ts (DB · D 함수는 가짜)
// 📚 근거 — 03 §6.8
// ══════════════════════════════════════════════════════════════
import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { CareLogService } from '../care-logs/care-logs.service.js';
import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { SosService } from '../feeding-sos/feeding-sos.service.js';
import type { FeedingSpotsRepository } from './feeding-spots.repository.js';
import type { SpotCoreService } from './spot-core.service.js';
import { SpotDeleteService } from './spot-delete.service.js';

const USER: RequestUser = { id: 7, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };

function setup({
  spot = { authorId: 7, deletedAt: null } as { authorId: number; deletedAt: Date | null } | null,
  sosStatus = null as 'OPEN' | 'ACCEPTED' | null,
  removedLog = false,
} = {}) {
  const tx = {} as Tx;
  const repository = {
    lockById: vi.fn().mockResolvedValue(spot),
    lockIdsByAuthor: vi.fn().mockResolvedValue([1, 2]),
    lockActiveSosStatus: vi.fn().mockResolvedValue(sosStatus),
    markDeleted: vi.fn(),
  };
  const spotCore = { changeFeedCount: vi.fn() };
  const sos = { closeActiveBySpot: vi.fn() };
  const careLogs = { removeTodayBySpot: vi.fn().mockResolvedValue({ removedLog }) };
  const service = new SpotDeleteService(
    {
      db: { transaction: (run: (t: Tx) => Promise<unknown>) => run(tx) },
    } as unknown as PrismaService,
    repository as unknown as FeedingSpotsRepository,
    spotCore as unknown as SpotCoreService,
    sos as unknown as SosService,
    careLogs as unknown as CareLogService,
  );
  return { service, repository, spotCore, sos, careLogs, tx };
}

describe('SpotDeleteService.delete', () => {
  it('삭제 표시 · SOS 마감 · 오늘 기록 정리를 같은 tx로 한다', async () => {
    const { service, repository, spotCore, sos, careLogs, tx } = setup();

    await service.delete(USER, 5, 'NONE');

    expect(repository.markDeleted).toHaveBeenCalledWith(tx, 5);
    expect(sos.closeActiveBySpot).toHaveBeenCalledWith(tx, 5, 'SPOT_DELETED');
    expect(careLogs.removeTodayBySpot).toHaveBeenCalledWith(tx, 5);
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('오늘 급식 기록을 지웠으면 누적 급식 수를 -1 한다', async () => {
    const { service, spotCore, tx } = setup({ removedLog: true });

    await service.delete(USER, 5, 'NONE');

    expect(spotCore.changeFeedCount).toHaveBeenCalledWith(tx, 5, -1);
  });

  it.each([
    [null, 'OPEN'],
    ['OPEN', 'NONE'],
    ['ACCEPTED', 'OPEN'],
  ] as const)('지금 %s인데 화면은 %s면 409이고 아무것도 바꾸지 않는다', async (now, expected) => {
    const { service, repository, sos } = setup({ sosStatus: now });

    await expect(service.delete(USER, 5, expected)).rejects.toMatchObject({
      response: { code: 'STATE_CHANGED' },
    });
    await expect(service.delete(USER, 5, expected)).rejects.toThrow(ConflictException);
    expect(repository.markDeleted).not.toHaveBeenCalled();
    expect(sos.closeActiveBySpot).not.toHaveBeenCalled();
  });

  it.each([
    ['없는 밥자리', null],
    ['남의 밥자리', { authorId: 8, deletedAt: null }],
    ['이미 삭제한 밥자리', { authorId: 7, deletedAt: new Date() }],
  ])('%s는 404', async (_name, spot) => {
    const { service, repository } = setup({ spot });

    await expect(service.delete(USER, 5, 'NONE')).rejects.toThrow(NotFoundException);
    expect(repository.markDeleted).not.toHaveBeenCalled();
  });
});

describe('SpotDeleteService.deleteAllByAuthor', () => {
  it('작성자의 밥자리를 하나씩 모두 정리하고 SOS 상태는 보지 않는다', async () => {
    const { service, repository, sos, tx } = setup();

    await service.deleteAllByAuthor(tx, 7);

    expect(repository.markDeleted.mock.calls.map((call) => call[1])).toEqual([1, 2]);
    expect(sos.closeActiveBySpot).toHaveBeenCalledTimes(2);
    expect(repository.lockActiveSosStatus).not.toHaveBeenCalled();
  });
});
