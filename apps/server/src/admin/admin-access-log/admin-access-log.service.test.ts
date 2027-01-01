// 어드민 접속기록 접수 창구(service) 시험 (D21)
// 확인 대상: AdminAccessLogService (record · flush · onApplicationShutdown)
// - 집배원(sender)과 타이머를 가짜로 바꿔 AWS·실제 5초 대기 없이 확인.
// - 묶음 기준(50건·5초), 전송 실패 시 일반 로그 대체, 상한 초과, 줄 세우기, 종료 마무리, 던지지 않음.

import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import type { Env } from '../../config/env.validation.js';
import type { AdminAccessLogEntry } from './admin-access-log.format.js';
import type { AdminAccessLogRecord, AdminAccessLogSender } from './admin-access-log.sender.js';
import {
  AdminAccessLogService,
  BUFFER_SIZE,
  FLUSH_INTERVAL_MS,
  MAX_BUFFER_SIZE,
} from './admin-access-log.service.js';

const GROUP = '/gilnyang/test/admin-access';

// 번호를 구분할 수 있도록 path에 번호를 넣은 접속기록 한 줄
function entryOf(n: number): AdminAccessLogEntry {
  return {
    time: '2026-12-31T14:20:05+09:00',
    event: 'REQUEST',
    adminId: 1,
    ip: '203.0.113.5',
    method: 'GET',
    path: `/api/admin/v1/users/${n}`,
    status: 200,
    targetIds: [n],
  };
}

type SendFn = (group: string, records: AdminAccessLogRecord[]) => Promise<void>;

function createService(options: { group?: string | undefined; send?: SendFn } = {}) {
  // group: undefined를 명시하면 '로그 그룹 없음'으로 취급해야 하므로, 기본값 구조분해 대신 키 존재 여부로 판단
  const group = 'group' in options ? options.group : GROUP;
  const send = options.send ?? (async () => {});
  const sendMock = vi.fn(send);
  const sender = { send: sendMock } as unknown as AdminAccessLogSender;
  const config = { get: () => group } as unknown as ConfigService<Env, true>;
  const service = new AdminAccessLogService(config, sender);
  return { service, sendMock };
}

// 보낸 묶음에서 번호만 뽑아 보기 쉽게 변환
function numbersOf(records: AdminAccessLogRecord[]): number[] {
  return records.map((r) => (JSON.parse(r.message) as AdminAccessLogEntry).targetIds[0]);
}

describe('AdminAccessLogService', () => {
  let logSpy: MockInstance<Logger['log']>;
  let warnSpy: MockInstance<Logger['warn']>;
  let errorSpy: MockInstance<Logger['error']>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T05:20:05Z'));
    logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('로그 그룹이 없을 때', () => {
    it('AWS로 보내지 않고 일반 로그로만 출력한다', async () => {
      const { service, sendMock } = createService({ group: undefined });
      service.record(entryOf(1));
      await vi.advanceTimersByTimeAsync(FLUSH_INTERVAL_MS * 2);
      await service.flush();

      expect(sendMock).not.toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('ADMIN_ACCESS_LOG {'));
    });

    it('시작할 때 경고를 남긴다', () => {
      createService({ group: undefined });
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('로그 그룹이 있으면 시작 경고가 없다', () => {
      createService();
      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  describe('묶음 기준', () => {
    it(`${BUFFER_SIZE - 1}건까지는 보내지 않고, ${BUFFER_SIZE}건째에 즉시 보낸다`, async () => {
      const { service, sendMock } = createService();
      for (let i = 1; i < BUFFER_SIZE; i++) service.record(entryOf(i));
      await vi.advanceTimersByTimeAsync(0);
      expect(sendMock).not.toHaveBeenCalled();

      service.record(entryOf(BUFFER_SIZE));
      await vi.advanceTimersByTimeAsync(0);
      expect(sendMock).toHaveBeenCalledTimes(1);
      const [group, records] = sendMock.mock.calls[0];
      expect(group).toBe(GROUP);
      expect(records).toHaveLength(BUFFER_SIZE);
    });

    it('첫 줄이 들어온 지 5초가 지나면 개수와 무관하게 보낸다', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(1));

      await vi.advanceTimersByTimeAsync(FLUSH_INTERVAL_MS - 1);
      expect(sendMock).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(sendMock).toHaveBeenCalledTimes(1);
      expect(numbersOf(sendMock.mock.calls[0][1])).toEqual([1]);
    });

    it('5초 기준은 첫 줄 시점이다 (줄이 더 들어와도 예약이 밀리지 않고, 한 묶음으로 보낸다)', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(1));
      await vi.advanceTimersByTimeAsync(3_000);
      service.record(entryOf(2));
      await vi.advanceTimersByTimeAsync(2_000); // 첫 줄로부터 5초

      expect(sendMock).toHaveBeenCalledTimes(1);
      expect(numbersOf(sendMock.mock.calls[0][1])).toEqual([1, 2]);
    });

    it('줄이 여러 개 들어와도 5초 예약은 하나만 유지하고, 전송하면 예약이 없어진다', async () => {
      const { service } = createService();
      service.record(entryOf(1));
      service.record(entryOf(2));
      service.record(entryOf(3));
      expect(vi.getTimerCount()).toBe(1);

      await service.flush();
      expect(vi.getTimerCount()).toBe(0);
    });

    it('전송한 뒤 새 줄이 들어오면 새 5초 예약을 한다', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(1));
      await vi.advanceTimersByTimeAsync(FLUSH_INTERVAL_MS);
      service.record(entryOf(2));
      await vi.advanceTimersByTimeAsync(FLUSH_INTERVAL_MS);

      expect(sendMock).toHaveBeenCalledTimes(2);
      expect(numbersOf(sendMock.mock.calls[1][1])).toEqual([2]);
    });

    it('50건으로 즉시 보내면 남은 5초 예약은 취소되어 빈 전송이 일어나지 않는다', async () => {
      const { service, sendMock } = createService();
      for (let i = 1; i <= BUFFER_SIZE; i++) service.record(entryOf(i));
      await vi.advanceTimersByTimeAsync(FLUSH_INTERVAL_MS * 2);
      expect(sendMock).toHaveBeenCalledTimes(1);
    });

    it('쪽지의 timestamp는 기록한 시각(밀리초)이다', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(1));
      await service.flush();
      expect(sendMock.mock.calls[0][1][0].timestamp).toBe(Date.parse('2026-12-31T05:20:05Z'));
    });

    it('쪽지의 message는 접속기록 한 줄의 JSON이다', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(7));
      await service.flush();
      expect(JSON.parse(sendMock.mock.calls[0][1][0].message)).toEqual(entryOf(7));
    });
  });

  describe('flush', () => {
    it('우편함이 비어 있으면 sender를 부르지 않는다', async () => {
      const { service, sendMock } = createService();
      await service.flush();
      expect(sendMock).not.toHaveBeenCalled();
    });

    it('수동으로 부르면 5초를 기다리지 않고 보낸다', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(1));
      await service.flush();
      expect(sendMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('전송 실패', () => {
    it('실패해도 던지지 않고, 줄을 일반 로그로 대신 남기고 경고한다', async () => {
      const { service } = createService({
        send: async () => {
          throw new Error('aws down');
        },
      });
      service.record(entryOf(1));
      service.record(entryOf(2));

      await expect(service.flush()).resolves.toBeUndefined();

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('aws down'));
      const logged = logSpy.mock.calls.map((c) => String(c[0]));
      expect(logged.filter((l) => l.startsWith('ADMIN_ACCESS_LOG '))).toHaveLength(2);
      expect(logged[0]).toContain('/api/admin/v1/users/1');
    });

    it('한 번 실패해도 다음 줄은 정상적으로 전송된다', async () => {
      let fail = true;
      const { service, sendMock } = createService({
        send: async () => {
          if (fail) {
            fail = false;
            throw new Error('once');
          }
        },
      });
      service.record(entryOf(1));
      await service.flush();
      service.record(entryOf(2));
      await service.flush();

      expect(sendMock).toHaveBeenCalledTimes(2);
      expect(numbersOf(sendMock.mock.calls[1][1])).toEqual([2]);
    });

    it('실패한 묶음은 우편함에 되돌리지 않는다 (같은 줄을 반복 전송하지 않음)', async () => {
      const { service, sendMock } = createService({
        send: async () => {
          throw new Error('always');
        },
      });
      service.record(entryOf(1));
      await service.flush();
      await service.flush();
      expect(sendMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('우편함 상한', () => {
    it('한꺼번에 상한을 넘으면 오래된 것부터 버리고, 버린 줄은 일반 로그로 남긴다', async () => {
      const { service, sendMock } = createService();
      const total = MAX_BUFFER_SIZE + 200;
      // 동기 반복문 안에서는 전송이 시작되기 전에 줄이 계속 쌓임 (AWS가 느린 상황과 같음)
      for (let i = 1; i <= total; i++) service.record(entryOf(i));
      await service.flush();

      const sent = numbersOf(sendMock.mock.calls[0][1]);
      expect(sent).toHaveLength(MAX_BUFFER_SIZE);
      expect(sent[0]).toBe(201); // 1~200은 버려짐
      expect(sent.at(-1)).toBe(total);

      const logged = logSpy.mock.calls.map((c) => String(c[0]));
      expect(logged).toHaveLength(200);
      expect(logged[0]).toContain('/api/admin/v1/users/1"');
    });
  });

  describe('줄 세우기', () => {
    it('앞 전송이 끝나기 전에는 다음 전송을 시작하지 않고, 순서를 지킨다', async () => {
      const resolvers: Array<() => void> = [];
      const { service, sendMock } = createService({
        send: () => new Promise<void>((resolve) => resolvers.push(resolve)),
      });

      for (let i = 1; i <= BUFFER_SIZE; i++) service.record(entryOf(i));
      await vi.advanceTimersByTimeAsync(0);
      expect(sendMock).toHaveBeenCalledTimes(1); // 첫 전송 진행 중 (끝나지 않음)

      // 첫 전송이 끝나기 전에 또 50건
      for (let i = BUFFER_SIZE + 1; i <= BUFFER_SIZE * 2; i++) service.record(entryOf(i));
      await vi.advanceTimersByTimeAsync(0);
      expect(sendMock).toHaveBeenCalledTimes(1); // 아직 두 번째는 시작하지 않음

      resolvers[0]();
      await vi.advanceTimersByTimeAsync(0);
      expect(sendMock).toHaveBeenCalledTimes(2);
      expect(numbersOf(sendMock.mock.calls[0][1])[0]).toBe(1);
      expect(numbersOf(sendMock.mock.calls[1][1])[0]).toBe(BUFFER_SIZE + 1);
    });

    it('전송 중에 들어온 줄은 진행 중인 묶음에 섞이지 않는다', async () => {
      const resolvers: Array<() => void> = [];
      const { service, sendMock } = createService({
        send: () => new Promise<void>((resolve) => resolvers.push(resolve)),
      });
      for (let i = 1; i <= BUFFER_SIZE; i++) service.record(entryOf(i));
      await vi.advanceTimersByTimeAsync(0);

      service.record(entryOf(999));
      const firstBatch = numbersOf(sendMock.mock.calls[0][1]);
      expect(firstBatch).toHaveLength(BUFFER_SIZE);
      expect(firstBatch).not.toContain(999);
    });
  });

  describe('서버 종료', () => {
    it('남은 줄을 마저 보낸다', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(1));
      service.record(entryOf(2));
      await service.onApplicationShutdown();

      expect(sendMock).toHaveBeenCalledTimes(1);
      expect(numbersOf(sendMock.mock.calls[0][1])).toEqual([1, 2]);
    });

    it('종료 후에는 남은 5초 예약이 다시 전송하지 않는다', async () => {
      const { service, sendMock } = createService();
      service.record(entryOf(1));
      await service.onApplicationShutdown();
      await vi.advanceTimersByTimeAsync(FLUSH_INTERVAL_MS * 3);
      expect(sendMock).toHaveBeenCalledTimes(1);
    });

    it('보낼 것이 없어도 오류 없이 끝난다', async () => {
      const { service, sendMock } = createService();
      await expect(service.onApplicationShutdown()).resolves.toBeUndefined();
      expect(sendMock).not.toHaveBeenCalled();
    });

    it('전송이 실패해도 종료가 막히지 않는다', async () => {
      const { service } = createService({
        send: async () => {
          throw new Error('aws down');
        },
      });
      service.record(entryOf(1));
      await expect(service.onApplicationShutdown()).resolves.toBeUndefined();
    });
  });

  describe('record는 던지지 않는다', () => {
    it('JSON으로 바꿀 수 없는 값이 와도 던지지 않고 오류 로그만 남긴다', () => {
      const { service, sendMock } = createService();
      const circular = { ...entryOf(1) } as Record<string, unknown>;
      circular.self = circular;

      expect(() => service.record(circular as unknown as AdminAccessLogEntry)).not.toThrow();
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(sendMock).not.toHaveBeenCalled();
    });
  });
});
