// 어드민 접속기록을 모아서 sender에 넘기는 서비스 (D21)
//
// 전체 흐름
//   요청이 끝남 → record(줄) → 우편함(buffer)에 모음
//     → 50개가 차면 즉시 / 첫 줄이 들어온 지 5초가 지나면 → flush → sendBatch → sender.send → CloudWatch
//
// 지키는 원칙
// - record는 절대 던지지 않고 AWS를 기다리지도 않음. 어드민 응답이 접속기록 때문에 느려지거나 실패하면 안 됨.
// - 전송이 실패해도 요청은 영향 없음. 대신 실패한 줄을 일반 로그(/gilnyang/prod, 30일 보관)로 남겨
//   기록이 통째로 사라지지 않게 함.
// - 로그 그룹 환경변수가 없으면 AWS를 쓰지 않고 일반 로그로만 출력 (로컬·시험 환경).

import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { type Env } from '../../config/env.validation.js';
import { type AdminAccessLogEntry } from './admin-access-log.format.js';
import { AdminAccessLogSender, type AdminAccessLogRecord } from './admin-access-log.sender.js';

// 우편함에 이 개수가 모이면 5초를 기다리지 않고 즉시 전송
export const BUFFER_SIZE = 50;

// 첫 줄이 우편함에 들어온 시점부터 이 시간이 지나면 개수와 무관하게 전송 (서버가 갑자기 죽어도 잃는 건 최대 이 시간치)
export const FLUSH_INTERVAL_MS = 5_000;

// 우편함 최대 크기. AWS 장애가 길어져도 메모리가 무한히 늘지 않도록 상한을 둠.
export const MAX_BUFFER_SIZE = 1_000;

// 일반 로그에서 접속기록 줄만 검색하기 위한 말머리
const LOG_PREFIX = 'ADMIN_ACCESS_LOG';

@Injectable()
export class AdminAccessLogService implements OnApplicationShutdown {
  private readonly logger = new Logger(AdminAccessLogService.name);

  // 접속기록을 보낼 CloudWatch 로그 그룹. undefined이면 AWS로 보내지 않고 일반 로그로만 출력.
  private readonly logGroup: string | undefined;

  // 우편함. 아직 보내지 않은 쪽지(시각 + 내용)들. 오래된 것이 앞, 새것이 뒤.
  private buffer: AdminAccessLogRecord[] = [];

  // 5초 뒤 전송 예약. 예약이 없으면 undefined.
  private timer: NodeJS.Timeout | undefined;

  // 전송 줄 세우기. 항상 "마지막으로 예약된 전송"을 가리키며, 새 전송은 이 뒤에 이어 붙임 (flush 참고).
  private queue: Promise<void> = Promise.resolve();

  constructor(
    config: ConfigService<Env, true>,
    // 실제 전송을 맡는 집배원. 시험에서는 가짜로 바꿔 끼움.
    private readonly sender: AdminAccessLogSender,
  ) {
    this.logGroup = config.get('ADMIN_ACCESS_LOG_GROUP', { infer: true });

    if (!this.logGroup) {
      this.logger.warn('ADMIN_ACCESS_LOG_GROUP이 없어 접속기록을 CloudWatch로 보내지 않음');
    }
  }

  // 접속기록 한 줄을 받아 우편함에 넣음. 요청이 끝날 때마다 호출됨.
  // - 동기 함수. AWS를 기다리지 않고 바로 끝나야 어드민 응답이 느려지지 않음.
  // - 내부 오류도 밖으로 던지지 않음. 접속기록 문제로 어드민 요청이 실패하면 안 되기 때문.
  record(entry: AdminAccessLogEntry): void {
    try {
      // 1) CloudWatch는 문자열만 받으므로 객체를 JSON 문자열로 변환
      const message = JSON.stringify(entry);

      // 2) 로그 그룹이 없으면 AWS 전송 없이 일반 로그로만 출력하고 종료
      if (!this.logGroup) {
        this.logger.log(`${LOG_PREFIX} ${message}`);
        return;
      }

      // 3) 우편함에 추가. timestamp는 CloudWatch가 시간순 정렬에 쓰는 밀리초 숫자.
      this.buffer.push({ timestamp: Date.now(), message });

      // 4) 상한을 넘으면 오래된 것(앞쪽)부터 버림. 버리는 줄도 일반 로그에는 남겨 기록이 사라지지 않게 함.
      if (this.buffer.length > MAX_BUFFER_SIZE) {
        const dropped = this.buffer.splice(0, this.buffer.length - MAX_BUFFER_SIZE);
        for (const droppedRecord of dropped) {
          this.logger.log(`${LOG_PREFIX} ${droppedRecord.message}`);
        }
      }

      // 5) 50개가 찼으면 즉시 전송, 아니면 5초 뒤 전송 예약.
      //    void: 전송 완료를 기다리지 않겠다는 표시 (기다리면 어드민 응답이 느려짐).
      if (this.buffer.length >= BUFFER_SIZE) {
        void this.flush();
      } else {
        this.scheduleFlush();
      }
    } catch (error) {
      this.logger.error('접속기록 처리 실패', error);
    }
  }

  // 5초 뒤 전송 예약. 예약은 한 번에 하나만 유지.
  private scheduleFlush(): void {
    // 이미 예약이 있으면 추가하지 않음. 줄이 들어올 때마다 예약하면 예약이 쌓이고,
    // "첫 줄이 들어온 시점부터 5초"라는 기준도 흐트러짐.
    if (this.timer) return;

    this.timer = setTimeout(() => {
      void this.flush();
    }, FLUSH_INTERVAL_MS);

    // unref: 이 예약 하나 때문에 서버 프로세스가 종료되지 못하는 일을 방지
    this.timer.unref();
  }

  // 우편함을 통째로 꺼내 sender에 넘김. 실패해도 던지지 않음 (던지면 flush의 줄 세우기가 끊김).
  private async sendBatch(): Promise<void> {
    // 1) 5초 예약이 남아 있으면 취소. 지금 보내므로 예약은 필요 없음.
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }

    // 2) 보낼 것이 없으면 종료
    if (this.buffer.length === 0) return;

    // 3) 우편함을 통째로 꺼내고 새 우편함으로 교체. 전송하는 동안 들어오는 줄은 새 우편함에 쌓여
    //    이번 묶음과 섞이지 않음.
    const batch = this.buffer;
    this.buffer = [];

    // 4) 로그 그룹이 없는 경우는 record에서 걸러지므로 도달하지 않음. 타입 좁히기를 위한 확인.
    if (!this.logGroup) return;

    // 5) 전송. 실패하면 요청에는 영향 없이 줄을 일반 로그로 대신 남김.
    try {
      await this.sender.send(this.logGroup, batch);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `접속기록 CloudWatch 전송 실패, 일반 로그로 대체 (${batch.length}건): ${reason}`,
      );
      for (const failedRecord of batch) {
        this.logger.log(`${LOG_PREFIX} ${failedRecord.message}`);
      }
    }
  }

  // 전송을 한 번에 하나씩 순서대로 실행.
  // - queue(앞선 전송)가 끝난 뒤에 sendBatch가 실행되도록 이어 붙임. 전송이 겹쳐 실행되지 않음.
  // - sendBatch는 던지지 않으므로 queue가 실패 상태로 굳지 않음.
  // - 전송 시점에 우편함을 꺼내므로, 줄 서 있는 사이에 들어온 줄도 함께 전송됨.
  // - 외부(시험, 서버 종료 처리)에서도 호출하며, 반환된 Promise로 전송 완료를 기다릴 수 있음.
  flush(): Promise<void> {
    this.queue = this.queue.then(() => this.sendBatch());
    return this.queue;
  }

  // 서버 종료 시 Nest가 호출. 우편함에 남은 줄을 마저 전송.
  // - onApplicationShutdown은 HTTP 요청이 모두 끝난 뒤에 실행되므로 마지막 요청의 줄까지 우편함에 들어 있음.
  //   (onModuleDestroy는 요청이 처리 중일 수 있어 부적합)
  // - graceful-shutdown.ts의 25초 강제 종료 타이머 안에 끝나야 함.
  async onApplicationShutdown(): Promise<void> {
    await this.flush();
  }
}
