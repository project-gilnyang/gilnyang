// ══════════════════════════════════════════════════════════════
// 👤 담당: C — NestJS 의존성 조립
// 📍 이 파일: apps/server/src/admin/contents/contents.module.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — CatsModule(B) · FeedingSpotsModule(C) · FeedingSosModule(D) · NotificationsModule(A) · UploadsModule(B)
// 📚 근거 — 00 §6.5 (어드민 module → 각 서비스, 한 방향)
// ══════════════════════════════════════════════════════════════
// 어드민 담당 화면: A6 — 콘텐츠 관리
import { Module } from '@nestjs/common';
import { CatsModule } from '../../cats/cats.module.js';
import { FeedingSosModule } from '../../feeding-sos/feeding-sos.module.js';
import { FeedingSpotsModule } from '../../feeding-spots/feeding-spots.module.js';
import { NotificationsModule } from '../../notifications/notifications.module.js';
import { UploadsModule } from '../../uploads/uploads.module.js';
import { AdminContentsController } from './contents.controller.js';
import { AdminContentsRepository } from './contents.repository.js';
import { AdminContentsService } from './contents.service.js';

@Module({
  imports: [CatsModule, FeedingSpotsModule, FeedingSosModule, NotificationsModule, UploadsModule],
  controllers: [AdminContentsController],
  providers: [AdminContentsService, AdminContentsRepository],
})
export class AdminContentsModule {}
