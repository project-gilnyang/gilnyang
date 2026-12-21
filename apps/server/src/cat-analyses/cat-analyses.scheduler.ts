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
import { publicImageKeysOf } from './analysis-image-keys.js';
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

/**
 * 작업 하나가 만든 파일의 키.
 * 공개 이미지는 DB에 주소가 없어도 이름을 만들어 함께 지운다. 누끼가 실패하면 먼저 올라간 배경의 주소가 DB에 남지 않기 때문이다.
 */
function collectS3Keys(record: CatAnalysisRecord): { privateKeys: string[]; publicKeys: string[] } {
  const sourceKey = record.sourceImageUrl.trim().replace(/^\/+/, '');
  const savedKeys = [record.cutoutImageUrl, record.artBgUrl, record.bodyBgUrl]
    .map(extractPublicS3Key)
    .filter((key): key is string => key !== null);

  return {
    privateKeys: sourceKey ? [sourceKey] : [],
    publicKeys: [...new Set([...savedKeys, ...Object.values(publicImageKeysOf(record.id))])],
  };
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

      const targets = expired.map((record) => ({ id: record.id, ...collectS3Keys(record) }));

      // S3 삭제가 먼저 성공해야만 DB 행을 지워 고아 파일을 방지한다.
      const [failedPrivate, failedPublic] = await Promise.all([
        this.s3Storage.deleteObjects(
          'private',
          targets.flatMap((target) => target.privateKeys),
        ),
        this.s3Storage.deleteObjects(
          'public',
          targets.flatMap((target) => target.publicKeys),
        ),
      ]);

      // 지우지 못한 파일이 있는 작업만 행을 남겨 다음 회차에 다시 시도한다.
      const failedPrivateKeys = new Set(failedPrivate);
      const failedPublicKeys = new Set(failedPublic);
      const deletedIds = targets
        .filter(
          (target) =>
            !target.privateKeys.some((key) => failedPrivateKeys.has(key)) &&
            !target.publicKeys.some((key) => failedPublicKeys.has(key)),
        )
        .map((target) => target.id);

      const retryCount = targets.length - deletedIds.length;
      if (retryCount > 0) {
        this.logger.warn(`Cron ④ kept ${retryCount} records; some S3 files were not deleted`);
      }

      await this.repository.deleteByIds(deletedIds);
      this.logger.log(`Cleaned up ${deletedIds.length} expired cat_analyses records`);
    } catch (error) {
      this.logger.error(
        `Cron ④ cleanup failed; remaining records will retry next hour: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
