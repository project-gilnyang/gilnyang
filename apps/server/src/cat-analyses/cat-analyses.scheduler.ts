// ══════════════════════════════════════════════════════════════
// 👤 담당: B — Cron ④: 만료 미사용 분석 작업 및 이미지 정리
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.scheduler.ts
// 🔨 상태: 구현 완료 — S3(비공개·공개) 선삭제 → DB 후삭제 및 단위 테스트 검증.
// 🔗 협력 및 연결 — cat-analyses.repository.ts, s3-storage.service.ts.
// 📚 근거 — 00 §7, 02 §10.
// ══════════════════════════════════════════════════════════════

import { SERVICE_TIME_ZONE } from '@gilnyang/shared';
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { S3StorageService } from '../uploads/s3-storage.service.js';
import { CatAnalysesRepository, type CatAnalysisRecord } from './cat-analyses.repository.js';

function extractPublicS3Key(urlOrKey: string | null): string | null {
  if (!urlOrKey) return null;
  const trimmed = urlOrKey.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const key = new URL(trimmed).pathname.replace(/^\/+/, '');
      return key || null;
    } catch {
      return null;
    }
  }

  return trimmed.replace(/^\/+/, '') || null;
}

function collectS3Keys(records: CatAnalysisRecord[]): {
  privateKeys: string[];
  publicKeys: string[];
} {
  const privateKeys: string[] = [];
  const publicKeys: string[] = [];

  for (const record of records) {
    const sourceKey = record.sourceImageUrl.trim().replace(/^\/+/, '');
    if (sourceKey) {
      privateKeys.push(sourceKey);
    }

    const candidates = [record.cutoutImageUrl, record.artBgUrl, record.bodyBgUrl];
    for (const candidate of candidates) {
      const key = extractPublicS3Key(candidate);
      if (key) {
        publicKeys.push(key);
      }
    }
  }

  return { privateKeys, publicKeys };
}

@Injectable()
export class CatAnalysesScheduler {
  private readonly logger = new Logger(CatAnalysesScheduler.name);

  constructor(
    private readonly repository: CatAnalysesRepository,
    private readonly s3Storage: S3StorageService,
  ) {}

  /**
   * Cron ④: 매시간 `used_at IS NULL AND expires_at <= NOW()` 정리.
   * 안전 규칙: 반드시 S3 파일(비공개 원본 + 공개 누끼/배경) 먼저 삭제 후 DB 행 삭제.
   */
  @Cron('0 * * * *', { timeZone: SERVICE_TIME_ZONE })
  async cleanupExpiredAnalyses(): Promise<void> {
    try {
      const candidates = await this.repository.findExpiredUnused(new Date());
      if (candidates.length === 0) {
        return;
      }

      // 이중 확인 (02 §10): cats가 쓰고 있는 이미지가 하나라도 있는 작업은 파일 · 행 모두 남겨요.
      const imageUrls = candidates.flatMap((record) =>
        [record.cutoutImageUrl, record.artBgUrl, record.bodyBgUrl].filter(
          (url): url is string => url !== null,
        ),
      );
      const referenced = await this.repository.findReferencedImageUrls(imageUrls);
      const expired = candidates.filter(
        (record) =>
          ![record.cutoutImageUrl, record.artBgUrl, record.bodyBgUrl].some(
            (url) => url !== null && referenced.has(url),
          ),
      );
      const skippedCount = candidates.length - expired.length;
      if (skippedCount > 0) {
        this.logger.warn(`Cron ④ skipped ${skippedCount} records whose images are used by cats`);
      }
      if (expired.length === 0) {
        return;
      }

      const { privateKeys, publicKeys } = collectS3Keys(expired);

      // S3 삭제가 먼저 성공해야만 DB 행을 지워 고아 파일을 방지한다.
      await Promise.all([
        this.s3Storage.deleteObjects('private', privateKeys),
        this.s3Storage.deleteObjects('public', publicKeys),
      ]);

      await this.repository.deleteByIds(expired.map((record) => record.id));
      this.logger.log(`Cleaned up ${expired.length} expired cat_analyses records`);
    } catch (error) {
      this.logger.error(
        `Cron ④ cleanup failed; remaining records will retry next hour: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
