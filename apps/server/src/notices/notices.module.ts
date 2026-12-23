// 👤 담당: E — A 탈퇴 모듈은 NoticeService.removeReadsByUser를 사용해요 (00 §6.5).
import { Module } from '@nestjs/common';
import { NoticesController } from './notices.controller.js';
import { NoticesRepository } from './notices.repository.js';
import { NoticeService } from './notices.service.js';

@Module({
  controllers: [NoticesController],
  providers: [NoticeService, NoticesRepository],
  exports: [NoticeService],
})
export class NoticesModule {}
