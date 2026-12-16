// ══════════════════════════════════════════════════════════════
// 👤 담당: B — Cron ④: 만료 미사용 분석 작업 및 이미지 정리
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.scheduler.ts
// 🔨 상태: Level 2 스텁 — A ScheduleModule.forRoot() 등록 및 S3→DB 삭제 구현 필요.
// 🔗 협력 및 연결 — cat-analyses.repository.ts, s3-storage.service.ts.
// 📚 근거 — 00 §7, 02 §10.
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SERVICE_TIME_ZONE } from '@gilnyang/shared';

import { S3StorageService } from '../uploads/s3-storage.service.js';
import { CatAnalysesRepository } from './cat-analyses.repository.js';

@Injectable()
export class CatAnalysesScheduler {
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
    // TODO(B): findExpiredUnused -> S3 deleteObjects(private/public) -> deleteByIds
  }
}
