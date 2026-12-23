// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SosScheduler 단위 테스트
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.scheduler.test.ts
// 🔨 상태: Cron ② 스케줄러 테스트(2026-12-21) · Cron ① 스케줄러 테스트(2026-12-23) — 실행 주기 · 시간대 · 로그 · 오류를 삼키는지.
// ══════════════════════════════════════════════════════════════
//
// 실제 시계를 기다리지 않고 메서드를 직접 불러요. @Cron 설정은 데코레이터가 남긴 메타데이터로 확인해요.

import { SERVICE_TIME_ZONE } from '@gilnyang/shared';
import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SosService } from './feeding-sos.service.js';
import { SosScheduler } from './feeding-sos.scheduler.js';

// @Cron이 설정을 남기는 메타데이터 키. @nestjs/schedule이 밖으로 내보내지 않아 값을 그대로 적어요
// (라이브러리를 올렸을 때 키가 바뀌면 이 테스트가 알려 줘요).
const SCHEDULE_CRON_OPTIONS = 'SCHEDULE_CRON_OPTIONS';

function setup(result: Promise<number>) {
  const sosService = {
    expireOverdue: vi.fn(() => result),
    notifyTimePassed: vi.fn(() => result),
  };
  const scheduler = new SosScheduler(sosService as unknown as SosService);
  const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  return { scheduler, sosService, log, error };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SosScheduler.expireOverdue (Cron ②)', () => {
  it('5분마다 · KST 기준으로 등록돼요 (정책 04 §3.3 · §10.2)', () => {
    const options = Reflect.getMetadata(
      SCHEDULE_CRON_OPTIONS,
      SosScheduler.prototype.expireOverdue,
    ) as { cronTime: string; timeZone: string };

    expect(options.cronTime).toBe('*/5 * * * *');
    expect(options.timeZone).toBe(SERVICE_TIME_ZONE);
    expect(SERVICE_TIME_ZONE).toBe('Asia/Seoul');
  });

  it('서비스를 한 번 부르고, 만료가 있으면 건수를 로그로 남겨요', async () => {
    const { scheduler, sosService, log } = setup(Promise.resolve(3));

    await scheduler.expireOverdue();

    expect(sosService.expireOverdue).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('Cron ② expired 3 SOS');
  });

  it('만료가 없으면 로그를 남기지 않아요 (하루 288번 돌기 때문)', async () => {
    const { scheduler, log } = setup(Promise.resolve(0));

    await scheduler.expireOverdue();

    expect(log).not.toHaveBeenCalled();
  });

  it('서비스가 실패해도 던지지 않고 오류 로그만 남겨요 (다음 회차에 다시 시도)', async () => {
    const failure = new Error('DB 연결 끊김');
    const { scheduler, error } = setup(Promise.reject(failure));

    await expect(scheduler.expireOverdue()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(
      'Cron ② failed; will retry in 5 minutes: DB 연결 끊김',
      failure.stack,
    );
  });
});

describe('SosScheduler.notifyTimePassed (Cron ①)', () => {
  it('5분마다 · KST 기준으로 등록돼요 (정책 04 §3.3 · §10.1)', () => {
    const options = Reflect.getMetadata(
      SCHEDULE_CRON_OPTIONS,
      SosScheduler.prototype.notifyTimePassed,
    ) as { cronTime: string; timeZone: string };

    expect(options.cronTime).toBe('*/5 * * * *');
    expect(options.timeZone).toBe(SERVICE_TIME_ZONE);
  });

  it('서비스를 한 번 부르고, 알린 SOS가 있으면 수를 로그로 남겨요 (Cron ②는 부르지 않음)', async () => {
    const { scheduler, sosService, log } = setup(Promise.resolve(2));

    await scheduler.notifyTimePassed();

    expect(sosService.notifyTimePassed).toHaveBeenCalledTimes(1);
    expect(sosService.expireOverdue).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith('Cron ① notified 2 SOS');
  });

  it('알린 SOS가 없으면 로그를 남기지 않아요', async () => {
    const { scheduler, log } = setup(Promise.resolve(0));

    await scheduler.notifyTimePassed();

    expect(log).not.toHaveBeenCalled();
  });

  it('서비스가 실패해도 던지지 않고 오류 로그만 남겨요 (다음 회차에 다시 시도)', async () => {
    const failure = new Error('DB 연결 끊김');
    const { scheduler, error } = setup(Promise.reject(failure));

    await expect(scheduler.notifyTimePassed()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(
      'Cron ① failed; will retry in 5 minutes: DB 연결 끊김',
      failure.stack,
    );
  });
});
