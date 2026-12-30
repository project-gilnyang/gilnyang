// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Cron ③ 만료된 재가입 차단 기록 정리
// 📍 이 파일: apps/server/src/users/users.scheduler.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — users.module.ts, users.repository.ts
// 📚 근거 — 01 §10(Cron ③)
//
// 매일 03:00 KST에 `expires_at`이 지난 withdrawn_rejoin_blocks 행을 지워요.
// 14일이 지난 탈퇴자의 흔적까지 완전히 지우려는 거예요. 서버 컨테이너는 1개라 한 번만 돌아요.
// timeZone을 빼먹으면 UTC 03:00(한국 정오)에 돌아서 꼭 넣어요.
// 중복 알림 금지(알림을 보내지 않아요). 실패해도 서버가 죽지 않도록 로그만 남겨요.
// ══════════════════════════════════════════════════════════════

import { SERVICE_TIME_ZONE } from '@gilnyang/shared';
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersScheduler {
  private readonly logger = new Logger(UsersScheduler.name);

  constructor(private readonly userRepository: UsersRepository) {}

  //Cron: 정해진 시각에 정해진 일을 자동으로 시켜주는 도구
  //시간 읽는 법: 왼쪽 부터 분, 시, 일, 월, 요일 로 숫자가 들어감. * 는 아무때나 매번이라는 뜻
  //timeZone: UTC를 기준으로 하기 때문에 서비스를 사용할 지역으로 맞춰줘야함
  //logger는 CloudWatch에서 '만료된 재가입 차단 기록'을 검색하면 찾을 수 있다
  @Cron('0 3 * * *', { timeZone: SERVICE_TIME_ZONE })
  //크론 데코레이터 밑에 함수가 해당 시각에 자동으로 수행하는 일
  async removeExpiredRejoinBlocks(): Promise<void> {
    try {
      const removed = await this.userRepository.removeExpiredRejoinBlocks(new Date());
      this.logger.log(`만료된 재가입 차단 기록 ${removed}건을 지웠어요.`);
    } catch (error) {
      this.logger.error(`재가입 차단 기록 정리에 실패했어요: ${String(error)}`);
    }
  }
}
