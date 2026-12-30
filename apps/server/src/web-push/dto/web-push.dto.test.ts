// 담당 A · 웹 푸시 요청 DTO(구독 저장·삭제·알림 받기 설정)
// 실제 서버처럼 전역 검증 파이프(createValidationPipe)를 거쳐서 확인해요.
import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { DeleteMePushRequest } from './delete-me-push-subscriptions.dto.js';
import { PatchMePushRequest } from './patch-me-push-setting.dto.js';
import { PostMePushRequest } from './post-me-push-subscriptions.dto.js';

const pipe = createValidationPipe();
const post = (input: unknown) =>
  pipe.transform(input, { type: 'body', metatype: PostMePushRequest });
const remove = (input: unknown) =>
  pipe.transform(input, { type: 'body', metatype: DeleteMePushRequest });
const patch = (input: unknown) =>
  pipe.transform(input, { type: 'body', metatype: PatchMePushRequest });

// 시험용 가짜 구독 값이에요(실제 값이 아니에요).
const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/test-endpoint-1';
const SUBSCRIPTION = { endpoint: ENDPOINT, p256dh: 'test-p256dh-key', auth: 'test-auth-secret' };

describe('POST /me/push-subscriptions 요청', () => {
  it('브라우저별 구독 주소(Chrome·Safari·Firefox)와 키 2개를 받아요', async () => {
    const endpoints = [
      ENDPOINT,
      'https://web.push.apple.com/QOq0abc-_123',
      'https://updates.push.services.mozilla.com/wpush/v2/gAAAA',
    ];
    for (const endpoint of endpoints) {
      await expect(post({ ...SUBSCRIPTION, endpoint })).resolves.toEqual({
        ...SUBSCRIPTION,
        endpoint,
      });
    }
  });

  it.each([
    ['endpoint 없음', { p256dh: 'k', auth: 'a' }],
    ['p256dh 없음', { endpoint: ENDPOINT, auth: 'a' }],
    ['auth 없음', { endpoint: ENDPOINT, p256dh: 'k' }],
    ['빈 p256dh', { ...SUBSCRIPTION, p256dh: '' }],
    ['빈 auth', { ...SUBSCRIPTION, auth: '' }],
    ['숫자 auth', { ...SUBSCRIPTION, auth: 123 }],
    ['http 주소', { ...SUBSCRIPTION, endpoint: 'http://fcm.googleapis.com/fcm/send/x' }],
    ['프로토콜 없는 주소', { ...SUBSCRIPTION, endpoint: 'fcm.googleapis.com/fcm/send/x' }],
    ['주소가 아닌 문자열', { ...SUBSCRIPTION, endpoint: 'not-a-url' }],
    ['너무 긴 endpoint', { ...SUBSCRIPTION, endpoint: `https://a.com/${'x'.repeat(2048)}` }],
    ['너무 긴 p256dh', { ...SUBSCRIPTION, p256dh: 'k'.repeat(2049) }],
    ['너무 긴 auth', { ...SUBSCRIPTION, auth: 'a'.repeat(2049) }],
  ])('잘못된 요청은 거절해요: %s', async (_name, input) => {
    await expect(post(input)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('정해지지 않은 필드가 오면 거절해요(userId를 몰래 넣을 수 없어요)', async () => {
    await expect(post({ ...SUBSCRIPTION, userId: 1 })).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('DELETE /me/push-subscriptions 요청', () => {
  it('https 주소 하나만 받아요', async () => {
    await expect(remove({ endpoint: ENDPOINT })).resolves.toEqual({ endpoint: ENDPOINT });
  });

  it.each([
    ['endpoint 없음', {}],
    ['http 주소', { endpoint: 'http://fcm.googleapis.com/fcm/send/x' }],
    ['프로토콜 없는 주소', { endpoint: 'example.com' }],
    ['주소가 아닌 문자열', { endpoint: 'not-a-url' }],
    ['빈 문자열', { endpoint: '' }],
    ['너무 긴 endpoint', { endpoint: `https://a.com/${'x'.repeat(2048)}` }],
    ['정해지지 않은 필드', { endpoint: ENDPOINT, p256dh: 'k' }],
  ])('잘못된 요청은 거절해요: %s', async (_name, input) => {
    await expect(remove(input)).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('PATCH /me/push-setting 요청', () => {
  it.each([true, false])('enabled가 %s이면 받아요', async (enabled) => {
    await expect(patch({ enabled })).resolves.toEqual({ enabled });
  });

  it.each([
    ['enabled 없음', {}],
    ['문자열 "true"', { enabled: 'true' }],
    ['숫자 1', { enabled: 1 }],
    ['null', { enabled: null }],
    ['정해지지 않은 필드', { enabled: true, endpoint: ENDPOINT }],
  ])('잘못된 요청은 거절해요: %s', async (_name, input) => {
    await expect(patch(input)).rejects.toBeInstanceOf(BadRequestException);
  });
});
