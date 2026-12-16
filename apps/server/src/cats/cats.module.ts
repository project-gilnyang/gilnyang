// ══════════════════════════════════════════════════════════════
// 👤 담당: B — NestJS DI 연결 (도감 · 안부)
// 📍 이 파일: apps/server/src/cats/cats.module.ts
// 🔨 상태: Level 2 스텁 — A·C 모듈(Users·Notifications·Neighborhoods) 및 PrismaModule 준비 후 연결 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts, care.service.ts, cat-analyses.module.ts.
// 📚 근거 — 00 §6, 02 §6.7~6.11·§9.
// ══════════════════════════════════════════════════════════════

import { Module } from '@nestjs/common';

import { CatAnalysesModule } from '../cat-analyses/cat-analyses.module.js';
import { CareService } from './care.service.js';
import { CatsController } from './cats.controller.js';
import { CatsRepository } from './cats.repository.js';
import { CatsService } from './cats.service.js';

@Module({
  imports: [CatAnalysesModule],
  controllers: [CatsController],
  providers: [CatsService, CareService, CatsRepository],
  exports: [CatsService, CareService],
})
export class CatsModule {}
