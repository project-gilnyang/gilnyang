import { describe, expect, it, vi } from 'vitest';

import type { S3StorageService } from '../uploads/s3-storage.service.js';
import type { CatAnalysesRepository, CatAnalysisRecord } from './cat-analyses.repository.js';
import { CatAnalysesScheduler } from './cat-analyses.scheduler.js';
import { ANALYSIS_STATUS } from './dto/get-cat-analyses-analysisid.dto.js';

function createExpiredRecord(overrides: Partial<CatAnalysisRecord> = {}): CatAnalysisRecord {
  return {
    id: 'analysis-1',
    userId: 10,
    status: ANALYSIS_STATUS.SUCCEEDED,
    sourceImageUrl: 'private/cat-source/10/orig.webp',
    imageHash: 'a'.repeat(64),
    isFieldVerified: true,
    cutoutImageUrl: 'https://img.gilnyang.com/cutout/analysis-1.webp',
    artBgUrl: 'https://img.gilnyang.com/bg/analysis-1-art.webp',
    bodyBgUrl: null,
    suggestedName: null,
    suggestedCoatCode: null,
    suggestedAttribute: null,
    suggestedEarCut: null,
    suggestedNote: null,
    usedAt: null,
    expiresAt: new Date(Date.now() - 1000),
    ...overrides,
  };
}

describe('CatAnalysesScheduler (Cron ④)', () => {
  it('does nothing when there are no expired unused records', async () => {
    const repository = {
      findExpiredUnused: vi.fn(async () => []),
      findReferencedImageUrls: vi.fn(async () => new Set<string>()),
      deleteByIds: vi.fn(async () => undefined),
    } as unknown as CatAnalysesRepository;

    const s3Storage = {
      deleteObjects: vi.fn(async () => undefined),
    } as unknown as S3StorageService;

    const scheduler = new CatAnalysesScheduler(repository, s3Storage);
    await scheduler.cleanupExpiredAnalyses();

    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(repository.deleteByIds).not.toHaveBeenCalled();
  });

  it('deletes private and public S3 objects first, then deletes DB records', async () => {
    const callOrder: string[] = [];
    const records = [
      createExpiredRecord({ id: 'a1' }),
      createExpiredRecord({
        id: 'a2',
        sourceImageUrl: 'private/cat-source/10/orig-2.webp',
        cutoutImageUrl: null,
        artBgUrl: null,
        bodyBgUrl: null,
      }),
    ];

    const repository = {
      findExpiredUnused: vi.fn(async () => records),
      findReferencedImageUrls: vi.fn(async () => new Set<string>()),
      deleteByIds: vi.fn(async (ids: string[]) => {
        callOrder.push(`db:${ids.join(',')}`);
      }),
    } as unknown as CatAnalysesRepository;

    const s3Storage = {
      deleteObjects: vi.fn(async (visibility: 'public' | 'private', keys: string[]) => {
        callOrder.push(`s3:${visibility}:${keys.join(',')}`);
      }),
    } as unknown as S3StorageService;

    const scheduler = new CatAnalysesScheduler(repository, s3Storage);
    await scheduler.cleanupExpiredAnalyses();

    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', [
      'private/cat-source/10/orig.webp',
      'private/cat-source/10/orig-2.webp',
    ]);
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('public', [
      'cutout/analysis-1.webp',
      'bg/analysis-1-art.webp',
    ]);
    expect(repository.deleteByIds).toHaveBeenCalledWith(['a1', 'a2']);
    expect(callOrder[callOrder.length - 1]).toBe('db:a1,a2');
  });

  it('keeps DB rows intact when S3 deletion fails so the next run can retry', async () => {
    const repository = {
      findExpiredUnused: vi.fn(async () => [createExpiredRecord()]),
      findReferencedImageUrls: vi.fn(async () => new Set<string>()),
      deleteByIds: vi.fn(async () => undefined),
    } as unknown as CatAnalysesRepository;

    const s3Storage = {
      deleteObjects: vi.fn(async () => {
        throw new Error('S3 unavailable');
      }),
    } as unknown as S3StorageService;

    const scheduler = new CatAnalysesScheduler(repository, s3Storage);
    await scheduler.cleanupExpiredAnalyses();

    expect(repository.deleteByIds).not.toHaveBeenCalled();
  });

  it('skips records whose images are still used by cats (double check, 02 §10)', async () => {
    const records = [
      createExpiredRecord({ id: 'used-by-cat' }),
      createExpiredRecord({
        id: 'safe',
        sourceImageUrl: 'private/cat-source/10/safe.webp',
        cutoutImageUrl: null,
        artBgUrl: null,
        bodyBgUrl: null,
      }),
    ];
    const repository = {
      findExpiredUnused: vi.fn(async () => records),
      findReferencedImageUrls: vi.fn(
        async () => new Set(['https://img.gilnyang.com/cutout/analysis-1.webp']),
      ),
      deleteByIds: vi.fn(async () => undefined),
    } as unknown as CatAnalysesRepository;
    const s3Storage = {
      deleteObjects: vi.fn(async () => undefined),
    } as unknown as S3StorageService;

    const scheduler = new CatAnalysesScheduler(repository, s3Storage);
    await scheduler.cleanupExpiredAnalyses();

    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', [
      'private/cat-source/10/safe.webp',
    ]);
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('public', []);
    expect(repository.deleteByIds).toHaveBeenCalledWith(['safe']);
  });
});
