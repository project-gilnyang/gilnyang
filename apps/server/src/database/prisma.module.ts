// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Prisma DI
// 📍 이 파일: apps/server/src/database/prisma.module.ts
// 🔨 상태: 구현(2026-12-17) — @Global()이라 어느 모듈에서나 imports 없이 PrismaService 주입 가능.
// 🔗 협력 및 연결 — prisma.service.ts, app.module.ts(등록).
// 📚 근거 — 00 §5~7, 07(Prisma 8).

import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
