// 👤 담당: E — 공지 푸시는 A의 `NotificationService.sendNoticePush`가 맡아요(2026-12-30 A 연동).
import { Injectable } from '@nestjs/common';

import { NotificationService } from '../../notifications/notifications.service.js';

@Injectable()
export class NoticePushSender {
  constructor(private readonly notificationService: NotificationService) {}

  // 알림을 켠 사용자에게만 웹 푸시로 보내요(알림함에는 넣지 않아요). 실패는 A 쪽에서 로그만 남겨요.
  async sendNoticePush(input: { noticeId: number; title: string }): Promise<void> {
    await this.notificationService.sendNoticePush(input);
  }
}
