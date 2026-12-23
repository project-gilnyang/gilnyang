// 👤 담당: E — 어드민 공지 A4
import { Module } from '@nestjs/common';
import { NoticePushSender } from './notice-push.sender.js';
import { AdminNoticesController } from './notices.controller.js';
import { AdminNoticesRepository } from './notices.repository.js';
import { AdminNoticesService } from './notices.service.js';

@Module({
  controllers: [AdminNoticesController],
  providers: [AdminNoticesService, AdminNoticesRepository, NoticePushSender],
})
export class AdminNoticesModule {}
