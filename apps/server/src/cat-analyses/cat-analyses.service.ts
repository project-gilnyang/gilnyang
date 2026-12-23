// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책 (AI 분석 파이프라인 · 폴링 · 취소)
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.service.ts
// 🔨 상태: 구현 완료 — 비동기 파이프라인(60초 상한, 1인 1작업, AbortController) 및 단위 테스트 검증.
// 🔗 협력 및 연결 — cat-analyses.controller.ts, cat-analyses.repository.ts, cat-analysis-pipeline.adapters.ts, uploads/.
// 📚 근거 — 02 §6.2·§6.3·§6.4·§6.5, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { createHash, randomUUID } from 'node:crypto';
import { extname } from 'node:path';

import { IMAGE_UPLOAD, toKst } from '@gilnyang/shared';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import sharp from 'sharp';

import { CAT_ATTRIBUTE } from '../cats/dto/post-cats.dto.js';
import { ImageUrlService } from '../uploads/image-url.service.js';
import { S3StorageService } from '../uploads/s3-storage.service.js';
import type { UploadedImageFile } from '../uploads/uploads.service.js';
import { publicImageKeysOf } from './analysis-image-keys.js';
import {
  BriaBackgroundClient,
  CutoutNormalizer,
  GeminiImageClient,
  GeminiVisionClient,
  NoSubjectError,
  type VisionRecognitionResult,
} from './cat-analysis-pipeline.adapters.js';
import { CatAnalysesRepository, type CatAnalysisRecord } from './cat-analyses.repository.js';
import { resolveCoatAttribute, resolveSeason } from './cat-metadata.constants.js';
import {
  ANALYSIS_STAGE,
  ANALYSIS_STATUS,
  type AnalysisStage,
  type GetCatAnalysisResponseDto,
} from './dto/get-cat-analyses-analysisid.dto.js';
import type { PostCatAnalysisCancelResponseDto } from './dto/post-cat-analyses-analysisid-cancel.dto.js';
import type {
  PostCatAnalysesDto,
  PostCatAnalysesResponseDto,
} from './dto/post-cat-analyses.dto.js';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);
const ALLOWED_MIME_TYPES = new Set<string>([...IMAGE_UPLOAD.allowedMimeTypes, 'image/heif']);

const ANALYSIS_TTL_MS = 60 * 60 * 1000;
const PIPELINE_TIMEOUT_MS = 60_000;
/** AI 배경은 그림 생성과 검사를 합쳐 20초까지만 기다린다. 넘으면 배경 없이 진행한다 (02 §6.4) */
const BACKGROUND_TIMEOUT_MS = 20_000;
const SOURCE_WEBP_QUALITY = 85;
const PUBLIC_CACHE_CONTROL = 'public, max-age=31536000, immutable';
const PIPELINE_TIMEOUT_REASON = 'PIPELINE_TIMEOUT';
const BACKGROUND_TIMEOUT_REASON = 'BACKGROUND_TIMEOUT';

class PipelineAbortError extends Error {
  constructor(readonly reason: string) {
    super(`Pipeline aborted: ${reason}`);
    this.name = 'PipelineAbortError';
  }
}

function raceWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    const reason = typeof signal.reason === 'string' ? signal.reason : 'CANCELLED';
    return Promise.reject(new PipelineAbortError(reason));
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      const reason = typeof signal.reason === 'string' ? signal.reason : 'CANCELLED';
      reject(new PipelineAbortError(reason));
    };

    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

@Injectable()
export class CatAnalysesService implements OnModuleDestroy {
  private readonly logger = new Logger(CatAnalysesService.name);
  private readonly activeStages = new Map<string, AnalysisStage>();
  private readonly activeControllers = new Map<string, AbortController>();
  private readonly userActiveAnalysis = new Map<number, string>();

  constructor(
    private readonly repository: CatAnalysesRepository,
    private readonly s3Storage: S3StorageService,
    private readonly imageUrl: ImageUrlService,
    private readonly visionClient: GeminiVisionClient,
    private readonly briaClient: BriaBackgroundClient,
    private readonly cutoutNormalizer: CutoutNormalizer,
    private readonly imageClient: GeminiImageClient,
  ) {}

  onModuleDestroy(): void {
    for (const controller of this.activeControllers.values()) {
      controller.abort('SHUTDOWN');
    }
    this.activeControllers.clear();
    this.activeStages.clear();
    this.userActiveAnalysis.clear();
  }

  async startAnalysis(
    userId: number,
    file: UploadedImageFile | undefined,
    dto: PostCatAnalysesDto,
  ): Promise<PostCatAnalysesResponseDto> {
    this.validateFile(file);

    const normalizedWebp = await this.normalizeSourceToWebp(file.buffer);
    const imageHash = createHash('sha256').update(normalizedWebp).digest('hex');
    const sourceKey = `private/cat-source/${userId}/${randomUUID()}.webp`;

    await this.s3Storage.upload({
      visibility: 'private',
      key: sourceKey,
      body: normalizedWebp,
      contentType: 'image/webp',
    });

    const previousAnalysisId = this.userActiveAnalysis.get(userId);
    if (previousAnalysisId) {
      this.abortAnalysisRun(previousAnalysisId, 'SUPERSEDED');
    }

    const now = new Date();
    await this.repository.expireActiveByUser(userId, now);

    const record = await this.repository.createPending({
      userId,
      sourceImageUrl: sourceKey,
      imageHash,
      isFieldVerified: dto.isFieldVerified,
      expiresAt: new Date(now.getTime() + ANALYSIS_TTL_MS),
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort(PIPELINE_TIMEOUT_REASON);
    }, PIPELINE_TIMEOUT_MS);

    this.activeControllers.set(record.id, controller);
    this.activeStages.set(record.id, ANALYSIS_STAGE.CHECKING);
    this.userActiveAnalysis.set(userId, record.id);

    void this.runPipeline({
      analysisId: record.id,
      userId,
      imageBuffer: normalizedWebp,
      takenMonth: dto.takenMonth,
      signal: controller.signal,
    })
      .catch((error: unknown) => {
        // 결과를 저장하지 못한 경우(DB 오류 등). 행은 PROCESSING으로 남고, 다음 조회 때 getAnalysis가 정리한다.
        this.logger.error(
          `Failed to save result for analysis ${record.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      })
      .finally(() => {
        clearTimeout(timeoutId);
        this.activeControllers.delete(record.id);
        this.activeStages.delete(record.id);
        if (this.userActiveAnalysis.get(userId) === record.id) {
          this.userActiveAnalysis.delete(userId);
        }
      });

    return { analysisId: record.id };
  }

  async getAnalysis(userId: number, analysisId: string): Promise<GetCatAnalysisResponseDto> {
    let record = await this.repository.findByIdAndUser(analysisId, userId);

    // DB는 진행 중인데 이 서버에서 돌고 있지 않으면(분석 도중 서버 재시작 등) 끝날 수 없는 작업이다.
    // 계속 기다리지 않게 실패로 바꾼다. 그 사이 끝난 결과를 덮어쓰지 않도록 아직 PROCESSING인 행만 바꾸고 다시 읽는다.
    if (record?.status === ANALYSIS_STATUS.PROCESSING && !this.activeControllers.has(analysisId)) {
      await this.repository.failIfProcessing(analysisId, userId);
      record = await this.repository.findByIdAndUser(analysisId, userId);
    }

    if (!record) {
      throw new NotFoundException('분석 작업을 찾을 수 없어요.');
    }

    const stage =
      record.status === ANALYSIS_STATUS.PROCESSING
        ? (this.activeStages.get(record.id) ?? ANALYSIS_STAGE.CHECKING)
        : null;

    const suggested =
      record.status === ANALYSIS_STATUS.SUCCEEDED
        ? {
            name: record.suggestedName,
            coatCode: record.suggestedCoatCode,
            attribute: record.suggestedAttribute,
            earCut: record.suggestedEarCut,
            note: record.suggestedNote,
          }
        : null;

    return {
      analysisId: record.id,
      status: record.status,
      stage,
      cutoutImageUrl: record.cutoutImageUrl,
      artBgUrl: record.artBgUrl,
      bodyBgUrl: record.bodyBgUrl,
      suggested,
      expiresAt: toKst(record.expiresAt).format(),
    };
  }

  async cancelAnalysis(
    userId: number,
    analysisId: string,
  ): Promise<PostCatAnalysisCancelResponseDto> {
    const cancelled = await this.repository.markCancelled(analysisId, userId, new Date());
    if (!cancelled) {
      throw new NotFoundException('취소할 분석 작업을 찾을 수 없어요.');
    }

    this.abortAnalysisRun(analysisId, 'CANCELLED');
    return { cancelled: true };
  }

  private abortAnalysisRun(analysisId: string, reason: string): void {
    const controller = this.activeControllers.get(analysisId);
    if (controller && !controller.signal.aborted) {
      controller.abort(reason);
    }
    this.activeControllers.delete(analysisId);
    this.activeStages.delete(analysisId);
  }

  private async runPipeline(params: {
    analysisId: string;
    userId: number;
    imageBuffer: Buffer;
    takenMonth?: number;
    signal: AbortSignal;
  }): Promise<void> {
    const { analysisId, userId, imageBuffer, takenMonth, signal } = params;

    try {
      const vision = await raceWithAbort(this.visionClient.analyzeCat(imageBuffer), signal);
      if (signal.aborted) return;

      if (!vision.passed) {
        await this.repository.markResult(analysisId, {
          status: ANALYSIS_STATUS.FAILED_RECOGNITION,
        });
        return;
      }

      this.activeStages.set(analysisId, ANALYSIS_STAGE.CUTOUT);

      const [cutoutImageUrl, bgUrls] = await Promise.all([
        this.processCutout(analysisId, imageBuffer, signal),
        this.tryProcessBackgrounds(analysisId, vision, takenMonth, signal),
      ]);

      // 여기까지 왔으면 인식 · 누끼 · 초안은 끝났다. 60초가 지났어도 배경만 없는 것이므로 성공으로 저장한다 (02 §6.3 · §6.4).
      if (signal.aborted && signal.reason !== PIPELINE_TIMEOUT_REASON) return;

      const latest = await this.repository.findByIdAndUser(analysisId, userId);
      if (!latest || latest.expiresAt.getTime() <= Date.now()) {
        return;
      }

      await this.repository.markResult(analysisId, {
        status: ANALYSIS_STATUS.SUCCEEDED,
        cutoutImageUrl,
        artBgUrl: bgUrls.artBgUrl,
        bodyBgUrl: bgUrls.bodyBgUrl,
        suggestedName: vision.suggestedName,
        suggestedCoatCode: vision.suggestedCoatCode,
        suggestedAttribute: resolveCoatAttribute(vision.suggestedCoatCode),
        suggestedEarCut: vision.suggestedEarCut,
        suggestedNote: vision.suggestedNote,
      });
    } catch (error) {
      await this.handlePipelineError(analysisId, error, signal);
    }
  }

  private async processCutout(
    analysisId: string,
    imageBuffer: Buffer,
    signal: AbortSignal,
  ): Promise<string> {
    const rawPng = await raceWithAbort(this.briaClient.removeBackground(imageBuffer), signal);
    const cutoutWebp = await raceWithAbort(this.cutoutNormalizer.normalizeCutout(rawPng), signal);

    if (signal.aborted) {
      throw new PipelineAbortError(typeof signal.reason === 'string' ? signal.reason : 'CANCELLED');
    }

    const cutoutKey = publicImageKeysOf(analysisId).cutout;
    await this.s3Storage.upload({
      visibility: 'public',
      key: cutoutKey,
      body: cutoutWebp,
      contentType: 'image/webp',
      cacheControl: PUBLIC_CACHE_CONTROL,
    });

    if (!signal.aborted) {
      this.activeStages.set(analysisId, ANALYSIS_STAGE.COAT);
    }

    return this.imageUrl.toPublicUrl(cutoutKey);
  }

  private async tryProcessBackgrounds(
    analysisId: string,
    vision: VisionRecognitionResult,
    takenMonth: number | undefined,
    signal: AbortSignal,
  ): Promise<{ artBgUrl: string | null; bodyBgUrl: string | null }> {
    const timeout = new AbortController();
    const timeoutId = setTimeout(
      () => timeout.abort(BACKGROUND_TIMEOUT_REASON),
      BACKGROUND_TIMEOUT_MS,
    );

    try {
      const attribute = resolveCoatAttribute(vision.suggestedCoatCode) ?? CAT_ATTRIBUTE.SUN;
      const season = resolveSeason({ aiSeason: vision.season, takenMonth });

      const generated = await raceWithAbort(
        this.imageClient.generateBackgrounds({
          season,
          placeType: vision.placeType,
          timeOfDay: vision.timeOfDay,
          attribute,
        }),
        AbortSignal.any([signal, timeout.signal]),
      );

      if (!generated || signal.aborted) {
        return { artBgUrl: null, bodyBgUrl: null };
      }

      this.activeStages.set(analysisId, ANALYSIS_STAGE.NAMING);

      const { artBg: artKey, bodyBg: bodyKey } = publicImageKeysOf(analysisId);

      await Promise.all([
        this.s3Storage.upload({
          visibility: 'public',
          key: artKey,
          body: generated.artBgWebp,
          contentType: 'image/webp',
          cacheControl: PUBLIC_CACHE_CONTROL,
        }),
        this.s3Storage.upload({
          visibility: 'public',
          key: bodyKey,
          body: generated.bodyBgWebp,
          contentType: 'image/webp',
          cacheControl: PUBLIC_CACHE_CONTROL,
        }),
      ]);

      return {
        artBgUrl: this.imageUrl.toPublicUrl(artKey),
        bodyBgUrl: this.imageUrl.toPublicUrl(bodyKey),
      };
    } catch (error) {
      if (error instanceof PipelineAbortError) {
        if (error.reason === BACKGROUND_TIMEOUT_REASON) {
          this.logger.warn(`Background timed out for analysis ${analysisId}; falling back to null`);
        }
      } else {
        this.logger.warn(
          `Background generation failed for analysis ${analysisId}; falling back to null: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
      return { artBgUrl: null, bodyBgUrl: null };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async handlePipelineError(
    analysisId: string,
    error: unknown,
    signal: AbortSignal,
  ): Promise<void> {
    if (error instanceof PipelineAbortError || signal.aborted) {
      const reason =
        error instanceof PipelineAbortError
          ? error.reason
          : typeof signal.reason === 'string'
            ? signal.reason
            : 'CANCELLED';

      if (reason === PIPELINE_TIMEOUT_REASON) {
        await this.repository.markResult(analysisId, {
          status: ANALYSIS_STATUS.FAILED_ERROR,
        });
      }
      return;
    }

    if (error instanceof NoSubjectError) {
      await this.repository.markResult(analysisId, {
        status: ANALYSIS_STATUS.FAILED_RECOGNITION,
      });
      return;
    }

    this.logger.error(
      `Pipeline failed for analysis ${analysisId}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    await this.repository.markResult(analysisId, {
      status: ANALYSIS_STATUS.FAILED_ERROR,
    });
  }

  private validateFile(file: UploadedImageFile | undefined): asserts file is UploadedImageFile {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('업로드할 이미지 파일이 없어요.');
    }

    const actualSize = file.size > 0 ? file.size : file.buffer.length;
    if (actualSize > IMAGE_UPLOAD.maxOriginalBytes) {
      throw new BadRequestException('사진 용량이 너무 커요. 20MB 이하의 사진을 올려 주세요.');
    }

    const mime = file.mimetype.toLowerCase();
    const ext = extname(file.originalname || '').toLowerCase();
    const isMimeAllowed = ALLOWED_MIME_TYPES.has(mime);
    const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);

    if (!isMimeAllowed && !isExtAllowed) {
      throw new BadRequestException('지원하지 않는 사진 형식이에요. 다른 사진을 골라 주세요.');
    }
  }

  private async normalizeSourceToWebp(inputBuffer: Buffer): Promise<Buffer> {
    try {
      return await sharp(inputBuffer)
        .rotate()
        .resize({
          width: IMAGE_UPLOAD.resizeLongEdgePx,
          height: IMAGE_UPLOAD.resizeLongEdgePx,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: SOURCE_WEBP_QUALITY })
        .toBuffer();
    } catch {
      throw new BadRequestException('이미지 파일을 처리할 수 없어요. 다른 사진을 올려 주세요.');
    }
  }
}

export type { CatAnalysisRecord };
