// ══════════════════════════════════════════════════════════════
// 👤 담당: B — NestJS DI 연결 (AI 분석)
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.module.ts
// 🔨 상태: Level 2 스텁 — A PrismaModule 준비 후 AppModule에 등록 필요.
// 🔗 협력 및 연결 — uploads.module.ts, cat-analyses.controller.ts, cat-analyses.service.ts, cat-analyses.scheduler.ts.
// 📚 근거 — 02 §6.2·§6.3·§10.
// ══════════════════════════════════════════════════════════════

import { Module } from '@nestjs/common';

import { UploadsModule } from '../uploads/uploads.module.js';
import {
  BriaBackgroundClient,
  CutoutNormalizer,
  GeminiImageClient,
  GeminiVisionClient,
} from './cat-analysis-pipeline.adapters.js';
import { CatAnalysesController } from './cat-analyses.controller.js';
import { CatAnalysesRepository } from './cat-analyses.repository.js';
import { CatAnalysesScheduler } from './cat-analyses.scheduler.js';
import { CatAnalysesService } from './cat-analyses.service.js';

@Module({
  imports: [UploadsModule],
  controllers: [CatAnalysesController],
  providers: [
    CatAnalysesService,
    CatAnalysesRepository,
    CatAnalysesScheduler,
    GeminiVisionClient,
    BriaBackgroundClient,
    CutoutNormalizer,
    GeminiImageClient,
  ],
  exports: [CatAnalysesRepository],
})
export class CatAnalysesModule {}
