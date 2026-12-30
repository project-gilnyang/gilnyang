// ══════════════════════════════════════════════════════════════
// 👤 담당: A — WebPushSender 단위 테스트
// 📍 이 파일: apps/server/src/web-push/web-push.sender.test.ts
// 🔨 상태: 단위 테스트(2026-12-30). `web-push` 라이브러리는 가짜예요(vi.mock). 실제 푸시 서버 전송은 확인하지 않았어요(미검증).
// ══════════════════════════════════════════════════════════════
//
// 확인하는 것
//   - 처음 보낼 때(생성 때가 아니라) VAPID 키(subject·공개키·비밀키)를 한 번만 설정, 형식 오류면 failed
//   - 구독 모양({ endpoint, keys })·JSON 문자열 내용·TTL·timeout을 라이브러리에 그대로 넘김
//   - 성공 'sent' / 410·404 'gone' / 그 밖의 실패 'failed'(던지지 않음, endpoint는 로그에 남기지 않음)

import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import webpush from 'web-push';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Env } from '../config/env.validation.js';
import { PUSH_TIMEOUT_MS, PUSH_TTL_SECONDS, WebPushSender } from './web-push.sender.js';

vi.mock('web-push', () => ({
  default: { setVapidDetails: vi.fn(), sendNotification: vi.fn() },
}));

const TARGET = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/secret-endpoint-1',
  p256dh: 'p256dh-key',
  auth: 'auth-secret',
};
const PAYLOAD = { title: '제목', body: '본문', url: '/notices/1', tag: 'notice-1' };

function makeSender() {
  const values: Record<string, string> = {
    VAPID_SUBJECT: 'mailto:dev@example.com',
    VAPID_PUBLIC_KEY: 'public-key',
    VAPID_PRIVATE_KEY: 'private-key',
  };
  const config = { get: (key: string) => values[key] } as unknown as ConfigService<Env, true>;
  return new WebPushSender(config);
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('WebPushSender VAPID 설정', () => {
  it('만들 때는 설정하지 않아요 (키가 없는 시험 환경에서도 서버가 켜져야 해요)', () => {
    makeSender();

    expect(webpush.setVapidDetails).not.toHaveBeenCalled();
  });

  it('처음 보낼 때 subject·공개키·비밀키를 설정하고, 여러 번 보내도 한 번만 설정해요', async () => {
    vi.mocked(webpush.sendNotification).mockResolvedValue({} as never);
    const sender = makeSender();

    await sender.send(TARGET, PAYLOAD);
    await sender.send(TARGET, PAYLOAD);

    expect(webpush.setVapidDetails).toHaveBeenCalledTimes(1);
    expect(webpush.setVapidDetails).toHaveBeenCalledWith(
      'mailto:dev@example.com',
      'public-key',
      'private-key',
    );
  });

  it('키 설정이 실패하면(형식 오류) 던지지 않고 failed로 끝나요 — 푸시만 실패해요', async () => {
    vi.mocked(webpush.setVapidDetails).mockImplementationOnce(() => {
      throw new Error('Vapid public key must be a URL safe Base 64');
    });
    const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const sender = makeSender();

    await expect(sender.send(TARGET, PAYLOAD)).resolves.toBe('failed');
    expect(webpush.sendNotification).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe('WebPushSender.send', () => {
  it('구독({endpoint, keys})과 JSON 내용을 TTL·timeout과 함께 보내고 sent를 줘요', async () => {
    vi.mocked(webpush.sendNotification).mockResolvedValue({} as never);
    const sender = makeSender();

    const result = await sender.send(TARGET, PAYLOAD);

    expect(result).toBe('sent');
    expect(webpush.sendNotification).toHaveBeenCalledWith(
      { endpoint: TARGET.endpoint, keys: { p256dh: 'p256dh-key', auth: 'auth-secret' } },
      JSON.stringify(PAYLOAD),
      { TTL: PUSH_TTL_SECONDS, timeout: PUSH_TIMEOUT_MS },
    );
  });

  it('TTL은 1시간(3600초)이에요', () => {
    expect(PUSH_TTL_SECONDS).toBe(3600);
  });

  it.each([410, 404])('푸시 서버가 %s를 주면 gone이에요 (구독 삭제 대상)', async (statusCode) => {
    vi.mocked(webpush.sendNotification).mockRejectedValue(
      Object.assign(new Error('gone'), { statusCode }),
    );
    const sender = makeSender();

    await expect(sender.send(TARGET, PAYLOAD)).resolves.toBe('gone');
  });

  it.each([400, 401, 413, 429, 500, 503])(
    '푸시 서버가 %s를 주면 failed예요 (구독은 지우지 않아요)',
    async (statusCode) => {
      vi.mocked(webpush.sendNotification).mockRejectedValue(
        Object.assign(new Error('fail'), { statusCode }),
      );
      const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
      const sender = makeSender();

      await expect(sender.send(TARGET, PAYLOAD)).resolves.toBe('failed');
      warnSpy.mockRestore();
    },
  );

  it('네트워크 오류처럼 상태 코드가 없어도 던지지 않고 failed예요', async () => {
    vi.mocked(webpush.sendNotification).mockRejectedValue(new Error('ECONNRESET'));
    const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const sender = makeSender();

    await expect(sender.send(TARGET, PAYLOAD)).resolves.toBe('failed');
    warnSpy.mockRestore();
  });

  it('실패 로그에는 endpoint·구독 키를 남기지 않아요', async () => {
    vi.mocked(webpush.sendNotification).mockRejectedValue(
      Object.assign(new Error('fail'), { statusCode: 500 }),
    );
    const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const sender = makeSender();

    await sender.send(TARGET, PAYLOAD);

    const logged = JSON.stringify(warnSpy.mock.calls);
    expect(logged).not.toContain('secret-endpoint-1');
    expect(logged).not.toContain('auth-secret');
    expect(logged).not.toContain('p256dh-key');
    warnSpy.mockRestore();
  });
});
