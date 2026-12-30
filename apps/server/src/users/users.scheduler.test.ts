// 👤 담당: A — Cron ③ 시험: 만료된 재가입 차단 기록을 지우고, 실패해도 예외를 던지지 않아요.
import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { UsersScheduler } from './users.scheduler.js';

// @Cron이 설정을 남기는 메타데이터 키(D의 스케줄러 시험과 같은 방식으로 값을 그대로 적어요).
const SCHEDULE_CRON_OPTIONS = 'SCHEDULE_CRON_OPTIONS';

describe('UsersScheduler (Cron ③)', () => {
  it('지금 시각을 넘겨 만료된 기록을 지워요', async () => {
    const repository = { removeExpiredRejoinBlocks: vi.fn().mockResolvedValue(3) };
    const scheduler = new UsersScheduler(repository as never);
    const before = Date.now();
    await scheduler.removeExpiredRejoinBlocks();
    expect(repository.removeExpiredRejoinBlocks).toHaveBeenCalledTimes(1);
    const [now] = repository.removeExpiredRejoinBlocks.mock.calls[0] as [Date];
    expect(now.getTime()).toBeGreaterThanOrEqual(before);
  });

  it('DB 오류가 나도 예외를 던지지 않아요(서버가 죽지 않게)', async () => {
    const repository = { removeExpiredRejoinBlocks: vi.fn().mockRejectedValue(new Error('db')) };
    const scheduler = new UsersScheduler(repository as never);
    await expect(scheduler.removeExpiredRejoinBlocks()).resolves.toBeUndefined();
  });

  it('매일 03:00 KST로 등록돼 있어요', () => {
    const options = Reflect.getMetadata(
      SCHEDULE_CRON_OPTIONS,
      UsersScheduler.prototype.removeExpiredRejoinBlocks,
    ) as { cronTime: string; timeZone: string };
    expect(options.cronTime).toBe('0 3 * * *');
    expect(options.timeZone).toBe('Asia/Seoul');
  });
});
