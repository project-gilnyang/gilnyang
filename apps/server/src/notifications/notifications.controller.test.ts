// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NotificationsController 응답 헤더 시험
// 📍 이 파일: apps/server/src/notifications/notifications.controller.test.ts
// 🔨 상태: 단위 테스트(2026-12-30). 요청을 실제로 보내지 않고, 컨트롤러에 붙은 헤더 설정만 읽어요.
// ══════════════════════════════════════════════════════════════
//
// 확인하는 것: 알림 목록·안 읽은 개수 GET이 `Cache-Control: private, no-store`를 내려 브라우저가 예전 응답을 다시 쓰지 않아요.
// (Nest의 `@Header`는 `__headers__` 메타데이터로 저장돼요. 실제 HTTP 응답은 users의 통합 시험(GET /me)에서 확인해요.)

import 'reflect-metadata';

import { describe, expect, it } from 'vitest';

import { NotificationsController } from './notifications.controller.js';

const HEADERS_METADATA = '__headers__';

function headersOf(handler: (...args: never[]) => unknown) {
  return Reflect.getMetadata(HEADERS_METADATA, handler) as Array<{ name: string; value: string }>;
}

describe('NotificationsController GET 응답 캐시', () => {
  it.each([
    ['알림 목록', NotificationsController.prototype.getNotifications],
    ['안 읽은 개수', NotificationsController.prototype.getUnreadCount],
  ])('%s는 Cache-Control: private, no-store예요', (_name, handler) => {
    expect(headersOf(handler)).toContainEqual({
      name: 'Cache-Control',
      value: 'private, no-store',
    });
  });

  it('읽음 처리(PATCH)에는 붙이지 않아요 (응답이 캐시될 일이 없어요)', () => {
    expect(headersOf(NotificationsController.prototype.markRead) ?? []).toEqual([]);
  });
});
