// ══════════════════════════════════════════════════════════════
// 👤 담당: A — `web-push` 라이브러리로 푸시 1건 보내기
// 📍 이 파일: apps/server/src/web-push/web-push.sender.ts
// 🔨 상태: 구현(2026-12-30, 브랜치 feat/web-push-send). 실제 푸시 서버 전송은 아직 확인하지 않았어요(미검증).
// 🔗 협력 및 연결 — web-push.service.ts(누구에게 보낼지 정함), config/env.validation.ts(VAPID_*)
// 📚 근거 — 정책 01 §6.6(VAPID 키, 만료된 구독은 410이면 삭제), 08(SSM 환경변수)
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//   `web-push` 라이브러리를 직접 부르는 **유일한 곳**이에요. DB는 보지 않아요(지우는 일은 service가 해요).
//   1) 처음 보낼 때 VAPID 키(보내는 사람 신분증)를 한 번 설정해요. 서버가 켜질 때가 아니라 "처음 보낼 때"인 이유:
//      키가 없는 시험 환경에서도 서버(DI)가 켜져야 하고, 키 형식이 틀려도 푸시만 실패하게 하려는 거예요
//      (환경변수가 비어 있는지는 config/env.validation.ts가 서버 시작 때 이미 확인해요).
//   2) 구독 1개에 내용을 보내고 결과를 세 가지로 알려 줘요.
//        'sent'   : 푸시 서버가 받아 갔어요.
//        'gone'   : 푸시 서버가 "없는 구독"(410·404)이라고 했어요 → 호출한 쪽이 그 구독 행을 지워요.
//        'failed' : 그 밖의 실패(네트워크·4xx·5xx). 로그만 남기고 **절대 던지지 않아요**.
//   푸시 실패가 알림함 저장이나 공지 작성을 망치면 안 돼서, 이 함수는 오류를 밖으로 내보내지 않아요.

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import webpush from 'web-push';

import type { Env } from '../config/env.validation.js';
import type { PushTarget } from './web-push.repository.js';
import type { PushPayload } from './web-push.types.js';

/**
 * 푸시가 받는 사람에게 닿기까지 푸시 서버가 들고 있는 시간(초)이에요(사용자 결정, 정책에 값 없음·정책 미개정).
 * 기본값(4주)이면 꺼져 있던 브라우저가 켜질 때 한참 지난 SOS 알림이 늦게 도착해서 1시간으로 줄였어요.
 */
export const PUSH_TTL_SECONDS = 60 * 60;

/** 푸시 서버 응답을 기다리는 최대 시간(밀리초)이에요. 한 곳이 느려도 전체 발송이 오래 붙잡히지 않게 해요. */
export const PUSH_TIMEOUT_MS = 10_000;

/** 푸시 서버가 "이 구독은 더 이상 없다"고 알려 주는 상태 코드예요(정책 01 §6.6은 410, 일부 서버는 404). */
const GONE_STATUS_CODES = new Set([404, 410]);

export type PushSendResult = 'sent' | 'gone' | 'failed';

@Injectable()
export class WebPushSender {
  readonly #logger = new Logger(WebPushSender.name);
  readonly #config: ConfigService<Env, true>;
  #configured = false;

  constructor(config: ConfigService<Env, true>) {
    this.#config = config;
  }

  /** VAPID 키를 한 번만 설정해요. 형식이 잘못되면 오류를 던져요(send가 받아서 failed로 바꿔요). */
  #ensureConfigured(): void {
    if (this.#configured) return;
    webpush.setVapidDetails(
      this.#config.get('VAPID_SUBJECT', { infer: true }),
      this.#config.get('VAPID_PUBLIC_KEY', { infer: true }),
      this.#config.get('VAPID_PRIVATE_KEY', { infer: true }),
    );
    this.#configured = true;
  }

  async send(target: PushTarget, payload: PushPayload): Promise<PushSendResult> {
    try {
      this.#ensureConfigured();
      await webpush.sendNotification(
        { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
        JSON.stringify(payload),
        { TTL: PUSH_TTL_SECONDS, timeout: PUSH_TIMEOUT_MS },
      );
      return 'sent';
    } catch (error) {
      const statusCode = (error as { statusCode?: unknown })?.statusCode;
      if (typeof statusCode === 'number' && GONE_STATUS_CODES.has(statusCode)) {
        return 'gone';
      }
      // endpoint는 구독자를 가리키는 값이라 로그에 남기지 않고 상태 코드만 남겨요.
      this.#logger.warn(
        `웹 푸시 발송에 실패했어요 (status=${typeof statusCode === 'number' ? statusCode : '없음'})`,
      );
      return 'failed';
    }
  }
}
