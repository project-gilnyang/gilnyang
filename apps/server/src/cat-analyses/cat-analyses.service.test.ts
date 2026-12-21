import { randomUUID } from 'node:crypto';

import { BadRequestException, NotFoundException } from '@nestjs/common';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';

import { ImageUrlService } from '../uploads/image-url.service.js';
import type { S3StorageService, S3UploadInput } from '../uploads/s3-storage.service.js';
import type { UploadedImageFile } from '../uploads/uploads.service.js';
import {
  NoSubjectError,
  type BriaBackgroundClient,
  type CutoutNormalizer,
  type GeminiImageClient,
  type GeminiVisionClient,
  type VisionRecognitionResult,
} from './cat-analysis-pipeline.adapters.js';
import type { CatAnalysesRepository, CatAnalysisRecord } from './cat-analyses.repository.js';
import { CatAnalysesService } from './cat-analyses.service.js';
import { ANALYSIS_STATUS, type AnalysisStatus } from './dto/get-cat-analyses-analysisid.dto.js';

class InMemoryCatAnalysesRepository {
  readonly records = new Map<string, CatAnalysisRecord>();

  async createPending(data: {
    userId: number;
    sourceImageUrl: string;
    imageHash: string;
    isFieldVerified: boolean;
    expiresAt: Date;
  }): Promise<CatAnalysisRecord> {
    const record: CatAnalysisRecord = {
      id: randomUUID(),
      userId: data.userId,
      status: ANALYSIS_STATUS.PROCESSING,
      sourceImageUrl: data.sourceImageUrl,
      imageHash: data.imageHash,
      isFieldVerified: data.isFieldVerified,
      cutoutImageUrl: null,
      artBgUrl: null,
      bodyBgUrl: null,
      suggestedName: null,
      suggestedCoatCode: null,
      suggestedAttribute: null,
      suggestedEarCut: null,
      suggestedNote: null,
      usedAt: null,
      expiresAt: data.expiresAt,
    };
    this.records.set(record.id, record);
    return { ...record };
  }

  async findByIdAndUser(analysisId: string, userId: number): Promise<CatAnalysisRecord | null> {
    const record = this.records.get(analysisId);
    if (!record || record.userId !== userId) {
      return null;
    }
    return { ...record };
  }

  async expireActiveByUser(userId: number, now: Date): Promise<void> {
    for (const record of this.records.values()) {
      if (
        record.userId === userId &&
        record.status === ANALYSIS_STATUS.PROCESSING &&
        record.usedAt === null
      ) {
        record.expiresAt = now;
      }
    }
  }

  async markCancelled(analysisId: string, userId: number, now: Date): Promise<boolean> {
    const record = this.records.get(analysisId);
    if (!record || record.userId !== userId || record.usedAt !== null) {
      return false;
    }
    record.expiresAt = now;
    return true;
  }

  async failIfProcessing(analysisId: string, userId: number): Promise<void> {
    const record = this.records.get(analysisId);
    if (record?.userId === userId && record.status === ANALYSIS_STATUS.PROCESSING) {
      record.status = ANALYSIS_STATUS.FAILED_ERROR;
    }
  }

  async markResult(
    analysisId: string,
    data: Partial<CatAnalysisRecord> & { status: AnalysisStatus },
  ): Promise<void> {
    const record = this.records.get(analysisId);
    if (!record) return;
    Object.assign(record, data);
  }
}

async function createSampleImageFile(
  overrides: Partial<UploadedImageFile> = {},
): Promise<UploadedImageFile> {
  const buffer = await sharp({
    create: {
      width: 16,
      height: 16,
      channels: 3,
      background: { r: 240, g: 170, b: 90 },
    },
  })
    .png()
    .toBuffer();

  return {
    originalname: 'cat.png',
    mimetype: 'image/png',
    size: buffer.length,
    buffer,
    ...overrides,
  };
}

function createVisionPass(
  overrides: Partial<VisionRecognitionResult> = {},
): VisionRecognitionResult {
  return {
    passed: true,
    rejectReason: '',
    catCount: 1,
    isBlurry: false,
    hasHuman: false,
    suggestedName: '치즈',
    suggestedCoatCode: 'CHEESE',
    suggestedEarCut: 'YES',
    suggestedNote: '골목 햇살 아래 쉬고 있어요',
    season: null,
    timeOfDay: 'DAY',
    placeType: 'ALLEY',
    ...overrides,
  };
}

function createHarness(options?: {
  visionImpl?: (buf: Buffer) => Promise<VisionRecognitionResult>;
  briaImpl?: (buf: Buffer) => Promise<Buffer>;
  cutoutImpl?: (buf: Buffer) => Promise<Buffer>;
  imageImpl?: (input: Parameters<GeminiImageClient['generateBackgrounds']>[0]) => Promise<{
    artBgWebp: Buffer;
    bodyBgWebp: Buffer;
    style: 'SCENE' | 'ABSTRACT';
  } | null>;
}) {
  const repository = new InMemoryCatAnalysesRepository();
  const uploads: S3UploadInput[] = [];
  const s3Storage = {
    upload: vi.fn(async (input: S3UploadInput) => {
      uploads.push(input);
      return input.key;
    }),
    deleteObjects: vi.fn(async () => []),
    getPresignedGetUrl: vi.fn(async (key: string) => `https://signed.example/${key}`),
  } as unknown as S3StorageService;

  const imageUrl = new ImageUrlService(s3Storage);
  const visionClient = {
    analyzeCat: vi.fn(options?.visionImpl ?? (async () => createVisionPass())),
  } as unknown as GeminiVisionClient;
  const briaClient = {
    removeBackground: vi.fn(options?.briaImpl ?? (async () => Buffer.from('raw-png'))),
  } as unknown as BriaBackgroundClient;
  const cutoutNormalizer = {
    normalizeCutout: vi.fn(options?.cutoutImpl ?? (async () => Buffer.from('cutout-webp'))),
  } as unknown as CutoutNormalizer;
  const imageClient = {
    generateBackgrounds: vi.fn(
      options?.imageImpl ??
        (async () => ({
          artBgWebp: Buffer.from('art-webp'),
          bodyBgWebp: Buffer.from('body-webp'),
          style: 'SCENE' as const,
        })),
    ),
  } as unknown as GeminiImageClient;

  const service = new CatAnalysesService(
    repository as unknown as CatAnalysesRepository,
    s3Storage,
    imageUrl,
    visionClient,
    briaClient,
    cutoutNormalizer,
    imageClient,
  );

  return {
    service,
    repository,
    uploads,
    s3Storage,
    visionClient,
    briaClient,
    cutoutNormalizer,
    imageClient,
  };
}

async function flushMicrotasks(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 25));
}

describe('CatAnalysesService', () => {
  it('completes the full AI pipeline and stores public CDN URLs + takenMonth season', async () => {
    const { service, repository, uploads, imageClient } = createHarness();
    const file = await createSampleImageFile();

    const { analysisId } = await service.startAnalysis(42, file, {
      isFieldVerified: true,
      takenMonth: 10,
    });

    await flushMicrotasks();

    const result = await service.getAnalysis(42, analysisId);
    expect(result.status).toBe(ANALYSIS_STATUS.SUCCEEDED);
    expect(result.stage).toBeNull();
    expect(Number.isNaN(Date.parse(result.expiresAt))).toBe(false);
    expect(result.expiresAt).toMatch(/\+09:00$/);
    expect(result.cutoutImageUrl).toBe(`https://img.gilnyang.com/cutout/${analysisId}.webp`);
    expect(result.artBgUrl).toBe(`https://img.gilnyang.com/bg/${analysisId}-art.webp`);
    expect(result.bodyBgUrl).toBe(`https://img.gilnyang.com/bg/${analysisId}-body.webp`);
    expect(result.suggested).toEqual({
      name: '치즈',
      coatCode: 'CHEESE',
      attribute: 'SUN',
      earCut: 'YES',
      note: '골목 햇살 아래 쉬고 있어요',
    });

    expect(imageClient.generateBackgrounds).toHaveBeenCalledWith(
      expect.objectContaining({ season: 'AUTUMN', attribute: 'SUN' }),
    );
    expect(
      uploads.some((u) => u.visibility === 'private' && u.key.startsWith('private/cat-source/42/')),
    ).toBe(true);
    expect(repository.records.get(analysisId)?.imageHash).toHaveLength(64);
  });

  it('marks FAILED_RECOGNITION and skips cutout/background when Vision rejects', async () => {
    const { service, briaClient, imageClient } = createHarness({
      visionImpl: async () => createVisionPass({ passed: false, hasHuman: true }),
    });
    const file = await createSampleImageFile();

    const { analysisId } = await service.startAnalysis(1, file, { isFieldVerified: false });
    await flushMicrotasks();

    const result = await service.getAnalysis(1, analysisId);
    expect(result.status).toBe(ANALYSIS_STATUS.FAILED_RECOGNITION);
    expect(result.suggested).toBeNull();
    expect(briaClient.removeBackground).not.toHaveBeenCalled();
    expect(imageClient.generateBackgrounds).not.toHaveBeenCalled();
  });

  it('marks FAILED_RECOGNITION when CutoutNormalizer throws NoSubjectError', async () => {
    const { service } = createHarness({
      cutoutImpl: async () => {
        throw new NoSubjectError();
      },
    });
    const file = await createSampleImageFile();

    const { analysisId } = await service.startAnalysis(1, file, { isFieldVerified: true });
    await flushMicrotasks();

    const result = await service.getAnalysis(1, analysisId);
    expect(result.status).toBe(ANALYSIS_STATUS.FAILED_RECOGNITION);
  });

  it('falls back to null background URLs and still succeeds when AI background fails', async () => {
    const { service } = createHarness({
      imageImpl: async () => {
        throw new Error('Gemini image timeout');
      },
    });
    const file = await createSampleImageFile();

    const { analysisId } = await service.startAnalysis(7, file, { isFieldVerified: true });
    await flushMicrotasks();

    const result = await service.getAnalysis(7, analysisId);
    expect(result.status).toBe(ANALYSIS_STATUS.SUCCEEDED);
    expect(result.cutoutImageUrl).toBe(`https://img.gilnyang.com/cutout/${analysisId}.webp`);
    expect(result.artBgUrl).toBeNull();
    expect(result.bodyBgUrl).toBeNull();
  });

  it('aborts the previous PROCESSING job when the same user starts a new analysis (1-job-per-user)', async () => {
    let releaseFirstVision!: (val: VisionRecognitionResult) => void;
    let callCount = 0;

    const { service, repository, briaClient } = createHarness({
      visionImpl: async () => {
        callCount += 1;
        if (callCount === 1) {
          return new Promise<VisionRecognitionResult>((resolve) => {
            releaseFirstVision = resolve;
          });
        }
        return createVisionPass();
      },
    });
    const file = await createSampleImageFile();

    const first = await service.startAnalysis(9, file, { isFieldVerified: true });
    const second = await service.startAnalysis(9, file, { isFieldVerified: true });

    releaseFirstVision(createVisionPass());
    await flushMicrotasks();

    expect(repository.records.get(first.analysisId)?.status).toBe(ANALYSIS_STATUS.PROCESSING);
    expect(repository.records.get(second.analysisId)?.status).toBe(ANALYSIS_STATUS.SUCCEEDED);
    // Bria should only be called once (for the second, non-aborted job)
    expect(briaClient.removeBackground).toHaveBeenCalledTimes(1);
  });

  it('cancels an active analysis and discards late pipeline results', async () => {
    let releaseVision!: (val: VisionRecognitionResult) => void;
    const { service, repository, briaClient } = createHarness({
      visionImpl: async () =>
        new Promise<VisionRecognitionResult>((resolve) => {
          releaseVision = resolve;
        }),
    });
    const file = await createSampleImageFile();

    const { analysisId } = await service.startAnalysis(5, file, { isFieldVerified: false });
    const cancelRes = await service.cancelAnalysis(5, analysisId);
    expect(cancelRes).toEqual({ cancelled: true });

    releaseVision(createVisionPass());
    await flushMicrotasks();

    expect(repository.records.get(analysisId)?.status).toBe(ANALYSIS_STATUS.PROCESSING);
    expect(briaClient.removeBackground).not.toHaveBeenCalled();
  });

  describe('시간 초과', () => {
    const never = <T>() => new Promise<T>(() => {});

    // sharp는 실제로 돌아야 하므로 setTimeout만 가짜로 바꾸고, 남은 작업은 setImmediate로 흘려보낸다.
    async function settle(): Promise<void> {
      for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve));
    }
    async function startAndAdvance(service: CatAnalysesService, ms: number): Promise<string> {
      const file = await createSampleImageFile();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        const { analysisId } = await service.startAnalysis(3, file, { isFieldVerified: false });
        await settle();
        vi.advanceTimersByTime(ms);
        await settle();
        return analysisId;
      } finally {
        vi.useRealTimers();
      }
    }

    it('배경이 20초 안에 안 끝나면 배경 없이 성공한다', async () => {
      const { service } = createHarness({ imageImpl: () => never() });

      const analysisId = await startAndAdvance(service, 20_000);

      const result = await service.getAnalysis(3, analysisId);
      expect(result.status).toBe(ANALYSIS_STATUS.SUCCEEDED);
      expect(result.cutoutImageUrl).not.toBeNull();
      expect(result.artBgUrl).toBeNull();
      expect(result.bodyBgUrl).toBeNull();
    });

    it('배경이 20초 직전이면 아직 기다린다', async () => {
      const { service } = createHarness({ imageImpl: () => never() });

      const analysisId = await startAndAdvance(service, 19_999);

      expect((await service.getAnalysis(3, analysisId)).status).toBe(ANALYSIS_STATUS.PROCESSING);
      service.onModuleDestroy();
    });

    it('누끼가 끝난 뒤 배경을 기다리다 60초가 되면 배경 없이 성공한다', async () => {
      // 인식이 45초 걸려, 배경 20초 제한보다 전체 60초가 먼저 온다.
      const { service } = createHarness({
        visionImpl: () =>
          new Promise((resolve) => setTimeout(() => resolve(createVisionPass()), 45_000)),
        imageImpl: () => never(),
      });
      const file = await createSampleImageFile();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        const { analysisId } = await service.startAnalysis(3, file, { isFieldVerified: false });
        await settle();
        vi.advanceTimersByTime(45_000);
        await settle();
        expect((await service.getAnalysis(3, analysisId)).status).toBe(ANALYSIS_STATUS.PROCESSING);
        vi.advanceTimersByTime(15_000);
        await settle();

        const result = await service.getAnalysis(3, analysisId);
        expect(result.status).toBe(ANALYSIS_STATUS.SUCCEEDED);
        expect(result.cutoutImageUrl).not.toBeNull();
        expect(result.artBgUrl).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('누끼가 60초까지 안 끝나면 FAILED_ERROR', async () => {
      const { service } = createHarness({ briaImpl: () => never() });

      const analysisId = await startAndAdvance(service, 60_000);

      expect((await service.getAnalysis(3, analysisId)).status).toBe(ANALYSIS_STATUS.FAILED_ERROR);
    });
  });

  it('서버가 재시작돼 돌고 있지 않은 PROCESSING 작업은 조회 때 FAILED_ERROR로 바꾼다', async () => {
    const { service, repository } = createHarness();
    const orphan = await repository.createPending({
      userId: 3,
      sourceImageUrl: 'private/cat-source/3/a.webp',
      imageHash: 'a'.repeat(64),
      isFieldVerified: false,
      expiresAt: new Date(Date.now() + 60_000),
    });

    const result = await service.getAnalysis(3, orphan.id);

    expect(result.status).toBe(ANALYSIS_STATUS.FAILED_ERROR);
    expect(result.stage).toBeNull();
  });

  it('조회하는 사이에 분석이 끝났으면 성공 결과를 덮어쓰지 않는다', async () => {
    const { service, repository } = createHarness();
    const record = await repository.createPending({
      userId: 3,
      sourceImageUrl: 'private/cat-source/3/a.webp',
      imageHash: 'a'.repeat(64),
      isFieldVerified: false,
      expiresAt: new Date(Date.now() + 60_000),
    });
    // 첫 조회는 PROCESSING을 돌려주고, 그 직후 결과가 저장된 상황
    const find = repository.findByIdAndUser.bind(repository);
    vi.spyOn(repository, 'findByIdAndUser').mockImplementationOnce(async (id, userId) => {
      const stale = await find(id, userId);
      await repository.markResult(id, { status: ANALYSIS_STATUS.SUCCEEDED });
      return stale;
    });

    expect((await service.getAnalysis(3, record.id)).status).toBe(ANALYSIS_STATUS.SUCCEEDED);
  });

  it('throws BadRequestException for invalid files and NotFoundException for missing analysis', async () => {
    const { service } = createHarness();

    await expect(service.startAnalysis(1, undefined, { isFieldVerified: true })).rejects.toThrow(
      BadRequestException,
    );

    await expect(
      service.startAnalysis(
        1,
        {
          originalname: 'bad.txt',
          mimetype: 'text/plain',
          size: 10,
          buffer: Buffer.from('not-an-image'),
        },
        { isFieldVerified: true },
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(service.getAnalysis(1, randomUUID())).rejects.toThrow(NotFoundException);
  });
});
