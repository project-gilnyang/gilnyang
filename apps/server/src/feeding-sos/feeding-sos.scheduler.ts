// ══════════════════════════════════════════════════════════════
// 👤 담당: D — Cron
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.scheduler.ts
// 🔨 상태: 구현(2026-12-21) — Cron ② 5분마다 만료 · 알림 · Cron ① 5분마다 시간대 지남 알림(2026-12-23).
// 🔗 협력 및 연결 — feeding-sos.controller.ts, feeding-sos.module.ts, feeding-sos.repository.ts, feeding-sos.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.11 SOS 상세를 볼 수 있는 사람 (`GET /feeding-sos/:id`)
//
// ①②: 5분마다 시간대 경과 알림 및 지난 날짜 만료
// 모든 @Cron timeZone Asia/Seoul. 운영 server 1개. 중복 알림 금지.

import { Injectable, Logger } from '@nestjs/common';
import { SosService } from './feeding-sos.service.js';
import { SERVICE_TIME_ZONE } from '@gilnyang/shared';
import { Cron } from '@nestjs/schedule';

@Injectable()
export class SosScheduler {
  private readonly logger = new Logger(SosScheduler.name);
  constructor(private readonly sosService: SosService) {}

  /**
   * Cron ①: 5분마다 오늘 SOS의 시간대(MORNING 12시 · AFTERNOON 18시)가 지났는데
   * 완료 소식이 없으면 요청자 · 수락자에게 알려요 (정책 04 §10.1).
   * Cron ②와 메서드를 나눠서, 한쪽이 실패해도 다른 쪽은 돌아요. 실패하면 다음 회차에 다시 시도해요.
   */
  @Cron('*/5 * * * *', { timeZone: SERVICE_TIME_ZONE })
  async notifyTimePassed(): Promise<void> {
    try {
      const notifiedCount = await this.sosService.notifyTimePassed();
      if (notifiedCount > 0) {
        this.logger.log(`Cron ① notified ${notifiedCount} SOS`);
      }
    } catch (error) {
      this.logger.error(
        `Cron ① failed; will retry in 5 minutes: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * Cron ②: 5분마다 대상일(KST)이 지난 SOS를 만료해요 (정책 04 §10.2).
   * 배포로 00:00 회차를 놓쳐도 다음 회차가 처리하고, 실패해도 다음 회차에 다시 시도해요.
   */
  @Cron('*/5 * * * *', { timeZone: SERVICE_TIME_ZONE })
  async expireOverdue(): Promise<void> {
    try {
      const expiredCount = await this.sosService.expireOverdue();
      if (expiredCount > 0) {
        this.logger.log(`Cron ② expired ${expiredCount} SOS`);
      }
    } catch (error) {
      this.logger.error(
        `Cron ② failed; will retry in 5 minutes: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
