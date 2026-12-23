// 👤 담당: E — A의 공지 전용 웹 푸시 연결 전까지는 외부 발송이나 활동 알림 저장을 하지 않아요.
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NoticePushSender {
  private readonly logger = new Logger(NoticePushSender.name);

  // TODO(A 연동): NotificationService.sendNoticePush(input)로 위임해 웹 알림 허용자에게만 발송.
  async sendNoticePush(input: { noticeId: number; title: string }): Promise<void> {
    this.logger.debug(`공지 #${input.noticeId} 푸시 미연결`);
  }
}
