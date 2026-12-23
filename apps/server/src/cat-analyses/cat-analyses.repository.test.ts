import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import { CatAnalysesRepository, type CatAnalysisRecord } from './cat-analyses.repository.js';
import { ANALYSIS_STATUS } from './dto/get-cat-analyses-analysisid.dto.js';

function createSampleRecord(overrides: Partial<CatAnalysisRecord> = {}): CatAnalysisRecord {
  return {
    id: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
    userId: 7,
    status: ANALYSIS_STATUS.PROCESSING,
    sourceImageUrl: 'private/cat-source/7/orig.webp',
    imageHash: 'a'.repeat(64),
    isFieldVerified: true,
    cutoutImageUrl: null,
    artBgUrl: null,
    bodyBgUrl: null,
    suggestedName: null,
    suggestedCoatCode: null,
    suggestedAttribute: null,
    suggestedEarCut: null,
    suggestedNote: null,
    usedAt: null,
    expiresAt: new Date('2026-12-17T16:00:00Z'),
    ...overrides,
  };
}

function createPrismaMock() {
  const first = vi.fn();
  const all = vi.fn();
  const update = vi.fn();
  const updateAndCount = vi.fn();
  const deleteAndCount = vi.fn();

  const chain = {
    where: vi.fn(),
    first,
    all,
    update,
    updateAndCount,
    deleteAndCount,
  };
  chain.where.mockReturnValue(chain);

  const catAnalysis = {
    create: vi.fn(),
    where: vi.fn(() => chain),
  };

  const prisma = {
    db: {
      orm: {
        public: {
          CatAnalysis: catAnalysis,
        },
      },
    },
  } as unknown as PrismaService;

  return {
    prisma,
    catAnalysis,
    chain,
    first,
    all,
    update,
    updateAndCount,
    deleteAndCount,
  };
}

describe('CatAnalysesRepository', () => {
  it('createPending은 PROCESSING 상태로 새 분석 행을 생성한다', async () => {
    const { prisma, catAnalysis } = createPrismaMock();
    const expected = createSampleRecord();
    catAnalysis.create.mockResolvedValue(expected);

    const repo = new CatAnalysesRepository(prisma);
    const expiresAt = new Date('2026-12-17T16:00:00Z');
    const created = await repo.createPending({
      userId: 7,
      sourceImageUrl: 'private/cat-source/7/orig.webp',
      imageHash: 'a'.repeat(64),
      isFieldVerified: true,
      expiresAt,
    });

    expect(catAnalysis.create).toHaveBeenCalledWith({
      userId: 7,
      status: 'PROCESSING',
      sourceImageUrl: 'private/cat-source/7/orig.webp',
      imageHash: 'a'.repeat(64),
      isFieldVerified: true,
      expiresAt,
    });
    expect(created).toEqual(expected);
  });

  it('findByIdAndUser는 id와 userId로 단건을 조회한다', async () => {
    const { prisma, catAnalysis, first } = createPrismaMock();
    const expected = createSampleRecord();
    first.mockResolvedValue(expected);

    const repo = new CatAnalysesRepository(prisma);
    const found = await repo.findByIdAndUser(expected.id, 7);

    expect(catAnalysis.where).toHaveBeenCalledWith({ id: expected.id, userId: 7 });
    expect(first).toHaveBeenCalledTimes(1);
    expect(found).toEqual(expected);
  });

  it('expireActiveByUser는 사용자의 미사용 PROCESSING 작업의 expiresAt을 갱신한다', async () => {
    const { prisma, catAnalysis, chain, updateAndCount } = createPrismaMock();
    updateAndCount.mockResolvedValue(1);

    const repo = new CatAnalysesRepository(prisma);
    const now = new Date('2026-12-17T15:00:00Z');
    await repo.expireActiveByUser(7, now);

    expect(catAnalysis.where).toHaveBeenCalledWith({ userId: 7, status: 'PROCESSING' });
    expect(chain.where).toHaveBeenCalledTimes(1);
    expect(updateAndCount).toHaveBeenCalledWith({ expiresAt: now });
  });

  it('markCancelled는 갱신된 행이 1건 이상이면 true, 0건이면 false를 반환한다', async () => {
    const { prisma, updateAndCount } = createPrismaMock();
    const repo = new CatAnalysesRepository(prisma);
    const now = new Date('2026-12-17T15:00:00Z');

    updateAndCount.mockResolvedValueOnce(1).mockResolvedValueOnce(0);

    await expect(repo.markCancelled('id-1', 7, now)).resolves.toBe(true);
    await expect(repo.markCancelled('id-2', 7, now)).resolves.toBe(false);
  });

  it('failIfProcessing은 아직 PROCESSING인 내 작업만 FAILED_ERROR로 바꾼다', async () => {
    const { prisma, catAnalysis, updateAndCount } = createPrismaMock();
    const repo = new CatAnalysesRepository(prisma);

    await repo.failIfProcessing('id-1', 7);

    expect(catAnalysis.where).toHaveBeenCalledWith({ id: 'id-1', userId: 7, status: 'PROCESSING' });
    expect(updateAndCount).toHaveBeenCalledWith({ status: 'FAILED_ERROR' });
  });

  it('markResult는 해당 id 행의 분석 결과와 상태를 업데이트한다', async () => {
    const { prisma, catAnalysis, update } = createPrismaMock();
    update.mockResolvedValue(createSampleRecord({ status: ANALYSIS_STATUS.SUCCEEDED }));

    const repo = new CatAnalysesRepository(prisma);
    await repo.markResult('id-1', {
      status: ANALYSIS_STATUS.SUCCEEDED,
      cutoutImageUrl: 'https://img.gilnyang.com/cutout/id-1.webp',
    });

    expect(catAnalysis.where).toHaveBeenCalledWith({ id: 'id-1' });
    expect(update).toHaveBeenCalledWith({
      status: ANALYSIS_STATUS.SUCCEEDED,
      cutoutImageUrl: 'https://img.gilnyang.com/cutout/id-1.webp',
    });
  });

  it('findExpiredUnused는 미사용·만료 조건으로 전체 목록을 조회한다', async () => {
    const { prisma, catAnalysis, chain, all } = createPrismaMock();
    const rows = [createSampleRecord()];
    all.mockResolvedValue(rows);

    const repo = new CatAnalysesRepository(prisma);
    const result = await repo.findExpiredUnused(new Date('2026-12-17T17:00:00Z'));

    expect(catAnalysis.where).toHaveBeenCalledTimes(1);
    expect(chain.where).toHaveBeenCalledTimes(1);
    expect(all).toHaveBeenCalledTimes(1);
    expect(result).toEqual(rows);
  });

  it('deleteByIds는 빈 배열이면 DB를 호출하지 않고, 값이 있으면 deleteAndCount를 호출한다', async () => {
    const { prisma, catAnalysis, deleteAndCount } = createPrismaMock();
    const repo = new CatAnalysesRepository(prisma);

    await repo.deleteByIds([]);
    expect(catAnalysis.where).not.toHaveBeenCalled();
    expect(deleteAndCount).not.toHaveBeenCalled();

    deleteAndCount.mockResolvedValue(2);
    await repo.deleteByIds(['id-1', 'id-2']);
    expect(catAnalysis.where).toHaveBeenCalledTimes(1);
    expect(deleteAndCount).toHaveBeenCalledTimes(1);
  });
});
