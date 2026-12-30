// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/notifications/notifications.module.ts
// 🔨 상태: NotificationService 등록·export(2026-12-18), 알림함 API 컨트롤러 등록(2026-12-19), WebPushModule import(2026-12-30, 웹 푸시 발송).
// 🔗 협력 및 연결 — notifications.service.ts, notifications.repository.ts, app.module.ts.
// 📚 근거 — 01 §6.5.
// ══════════════════════════════════════════════════════════════
//
// 🧭 알림을 보내려는 모듈은 imports: [NotificationsModule]을 넣고 NotificationService를 주입받아요.
//    (전역 모듈이 아니라서 import하지 않으면 주입 오류가 나요. PrismaService만 전역이에요.)

import { Module } from '@nestjs/common';

import { WebPushModule } from '../web-push/web-push.module.js';
import { NotificationsRepository } from './notifications.repository.js';
import { NotificationService } from './notifications.service.js';
import { NotificationsController } from './notifications.controller.js';

@Module({
  imports: [WebPushModule],
  controllers: [NotificationsController],
  providers: [NotificationService, NotificationsRepository],
  exports: [NotificationService],
})
export class NotificationsModule {}
