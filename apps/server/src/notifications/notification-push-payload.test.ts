// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림 → 웹 푸시 내용 변환 단위 테스트
// 📍 이 파일: apps/server/src/notifications/notification-push-payload.test.ts
// 🔨 상태: 단위 테스트(2026-12-30). 순수 함수라 가짜 객체가 없어요.
// ══════════════════════════════════════════════════════════════

import { describe, expect, it } from 'vitest';

import {
  buildActivityPushPayload,
  buildNoticePushPayload,
  NOTICE_PUSH_TITLE,
  pushUrlForTarget,
} from './notification-push-payload.js';
import type { NotifyInput } from './notification.types.js';

const BASE: NotifyInput = {
  userId: 7,
  type: 'SOS_CREATED',
  title: '🚨 근처 밥자리에 급식 SOS가 열렸어요',
  targetName: '골목 밥자리',
  targetType: 'SOS',
  targetId: 31,
};

describe('pushUrlForTarget — 웹 TARGET_HREF와 같은 경로', () => {
  it.each([
    ['SOS', 5, '/feeding-sos/5'],
    ['SPOT', 6, '/feeding-spots/6'],
    ['CAT', 7, '/cats/7'],
  ] as const)('%s는 id를 붙인 경로예요', (type, id, expected) => {
    expect(pushUrlForTarget(type, id)).toBe(expected);
  });

  it('MY_HOME·INVITE_CODES는 id 없이 고정 경로예요', () => {
    expect(pushUrlForTarget('MY_HOME', null)).toBe('/me');
    expect(pushUrlForTarget('INVITE_CODES', null)).toBe('/me/invite-codes');
  });

  it('id가 필요한 종류인데 id가 없거나 대상이 없으면 null이에요 (sw.js가 홈으로 보내요)', () => {
    expect(pushUrlForTarget('SOS', null)).toBeNull();
    expect(pushUrlForTarget(null, null)).toBeNull();
  });
});

describe('buildActivityPushPayload', () => {
  it('제목·본문(대상 이름)·url·tag를 만들어요', () => {
    expect(buildActivityPushPayload(BASE)).toEqual({
      title: '🚨 근처 밥자리에 급식 SOS가 열렸어요',
      body: '골목 밥자리',
      url: '/feeding-sos/31',
      tag: 'SOS_CREATED-31',
    });
  });

  it('이동 대상이 없으면 url 없이, tag는 종류만 써요', () => {
    const payload = buildActivityPushPayload({ ...BASE, targetType: null, targetId: null });

    expect(payload).toEqual({
      title: BASE.title,
      body: '골목 밥자리',
      tag: 'SOS_CREATED',
    });
    expect('url' in payload).toBe(false);
  });

  it('대상 이름이 비어 있으면 body를 넣지 않아요', () => {
    const payload = buildActivityPushPayload({ ...BASE, targetName: '' });

    expect('body' in payload).toBe(false);
  });

  it('url은 항상 이 사이트 경로(/로 시작)예요 — sw.js는 다른 주소를 홈으로 돌려요', () => {
    const payload = buildActivityPushPayload({ ...BASE, targetType: 'CAT', targetId: 9 });

    expect(payload.url?.startsWith('/')).toBe(true);
  });
});

describe('buildNoticePushPayload', () => {
  it('제목은 고정 문구, 본문은 공지 제목, 공지 상세로 이동, tag는 공지별이에요', () => {
    expect(buildNoticePushPayload({ noticeId: 12, title: '서비스 점검 안내' })).toEqual({
      title: NOTICE_PUSH_TITLE,
      body: '서비스 점검 안내',
      url: '/notices/12',
      tag: 'notice-12',
    });
  });
});
