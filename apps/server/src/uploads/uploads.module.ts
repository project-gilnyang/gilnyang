// ══════════════════════════════════════════════════════════════
// 👤 담당: B — NestJS DI 연결 (공용 업로드)
// 📍 이 파일: apps/server/src/uploads/uploads.module.ts
// 🔨 상태: Level 2 스텁 — A 공통 가드/모듈 준비 후 AppModule에 등록 필요.
// 🔗 협력 및 연결 — uploads.controller.ts, uploads.service.ts, s3-storage.service.ts, image-url.service.ts.
// 📚 근거 — 00 §6, 02 §6.1·§9.
// ══════════════════════════════════════════════════════════════

import { Module } from '@nestjs/common';

import { ImageUrlService } from './image-url.service.js';
import { S3StorageService } from './s3-storage.service.js';
import { UploadsController } from './uploads.controller.js';
import { UploadsService } from './uploads.service.js';

@Module({
  controllers: [UploadsController],
  providers: [UploadsService, S3StorageService, ImageUrlService],
  exports: [S3StorageService, ImageUrlService],
})
export class UploadsModule {}
