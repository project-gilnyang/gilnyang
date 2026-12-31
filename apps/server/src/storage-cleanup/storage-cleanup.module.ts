// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 업로드 정리 Cron 모듈 (주소 없음)
// 📍 이 파일: apps/server/src/storage-cleanup/storage-cleanup.module.ts
// 🔨 상태: 구현(2026-12-31)
// 🔗 협력 및 연결 — app.module.ts(imports에 등록), uploads.module.ts(S3StorageService)
// 📚 근거 — 사용자 결정(2026-12-31), 정책 미개정
// ══════════════════════════════════════════════════════════════

import { Module } from '@nestjs/common';

import { UploadsModule } from '../uploads/uploads.module.js';
import { StorageCleanupRepository } from './storage-cleanup.repository.js';
import { StorageCleanupScheduler } from './storage-cleanup.scheduler.js';

@Module({
  imports: [UploadsModule],
  providers: [StorageCleanupRepository, StorageCleanupScheduler],
})
export class StorageCleanupModule {}
