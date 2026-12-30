// 👤 담당: A — 웹 푸시 API 3개를 "실제 서버처럼" 연결해서 시험 (DB만 가짜)
// 확인하는 것: 요청 → 점검·로그인·정지 가드 → 검증 파이프 → WebPushController → WebPushService → 오류 필터 응답이 정책 01 §6.6·06 #10~12 대로 나오는지
//   - POST   /me/push-subscriptions : 204 본문 없음, userId는 body가 아니라 쿠키에서, 구독 저장 + 켜기를 한 트랜잭션으로
//   - DELETE /me/push-subscriptions : 204, 정지 사용자도 가능(S 없음), 내 userId + endpoint로만 삭제
//   - PATCH  /me/push-setting       : 204, enabled 값 그대로, 정지 사용자는 403
//   - 공통: 쿠키 없음 401, 점검 중 503, 잘못된 body 400(DB까지 가지 않음)
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-) 시험해요.
// 미검증: 실제 DB의 UPSERT·롤백(여기서는 repository가 가짜예요).

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../auth/auth.module.js';
import { TokenService } from '../auth/token.service.js';
import { AllExceptionsFilter } from '../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../common/pipes/validation.pipe.js';
import { PrismaService } from '../database/prisma.service.js';
import { WebPushController } from './web-push.controller.js';
import { WebPushRepository } from './web-push.repository.js';
import { WebPushSender } from './web-push.sender.js';
import { WebPushService } from './web-push.service.js';

const USER_ID = 42;
const SUSPENDED_ID = 43;
const COOKIE_NAME = '__Host-gn_at';

// 시험용 가짜 구독 값이에요(실제 값이 아니에요).
const SUBSCRIPTION = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-endpoint-1',
  p256dh: 'test-p256dh-key',
  auth: 'test-auth-secret',
};

// ── 가짜들 ────────────────────────────────────────────────────────────────
const repository = {
  saveSubscription: vi.fn(),
  deleteSubscription: vi.fn(),
  setPushEnabled: vi.fn(),
};

const fakeTx = { name: 'fake-tx' };
const transaction = vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(fakeTx));
const maintenanceFirst = vi.fn();
const fakeDb = {
  transaction,
  orm: {
    public: {
      User: {
        first: vi.fn(async ({ id }: { id: number }) => {
          if (id === USER_ID) return { id, role: 'BUTLER', status: 'ACTIVE' };
          if (id === SUSPENDED_ID) return { id, role: 'BUTLER', status: 'SUSPENDED' };
          return null;
        }),
      },
      MaintenanceSetting: { first: maintenanceFirst },
    },
  },
};

@Global()
@Module({
  providers: [{ provide: PrismaService, useValue: { db: fakeDb } }],
  exports: [PrismaService],
})
class FakePrismaModule {}

// 실제 WebPushModule 대신, 같은 컨트롤러·서비스에 가짜 repository를 끼운 모듈이에요.
@Module({
  controllers: [WebPushController],
  providers: [
    WebPushService,
    { provide: WebPushRepository, useValue: repository },
    // 이 시험은 구독 저장·삭제·켜기 API만 봐요. 실제 푸시 발송은 하지 않아요(2026-12-30 발송 추가로 필요해진 부품).
    { provide: WebPushSender, useValue: { send: async () => 'sent' } },
  ],
})
class TestWebPushModule {}

@Module({
  imports: [
    // 시험용 가짜 키·설정이에요(실제 키가 아니에요).
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      load: [
        () => ({
          JWT_USER_ACCESS_SECRET_KEY: 'a'.repeat(32),
          JWT_USER_REFRESH_SECRET_KEY: 'b'.repeat(32),
          JWT_ADMIN_ACCESS_SECRET_KEY: 'c'.repeat(32),
          JWT_USER_ACCESS_TTL_SECONDS: 1800,
          JWT_USER_REFRESH_TTL_SECONDS: 1209600,
          JWT_USER_REFRESH_MAX_LIFETIME_SECONDS: 7776000,
          JWT_ADMIN_ACCESS_TTL_SECONDS: 28800,
          AUTH_COOKIE_PREFIX_ENABLED: true,
        }),
      ],
    }),
    FakePrismaModule,
    AuthModule,
    TestWebPushModule,
    RouterModule.register([{ path: 'api/v1', children: [TestWebPushModule] }]),
  ],
})
class TestRootModule {}

let app: INestApplication;
let baseUrl: string;
let cookie: string;
let suspendedCookie: string;

beforeAll(async () => {
  app = await NestFactory.create(TestRootModule, { logger: false });
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(0);
  baseUrl = await app.getUrl();
  const tokens = app.get(TokenService);
  cookie = `${COOKIE_NAME}=${tokens.generateUserAccessToken(USER_ID)}`;
  suspendedCookie = `${COOKIE_NAME}=${tokens.generateUserAccessToken(SUSPENDED_ID)}`;
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  maintenanceFirst.mockResolvedValue(null); // 점검 설정 행이 없으면 점검 중이 아니에요
  repository.saveSubscription.mockResolvedValue({ id: 1 });
  repository.deleteSubscription.mockResolvedValue(1);
  repository.setPushEnabled.mockResolvedValue(1);
});

type Result = { status: number; text: string; body: Record<string, unknown> | null };

async function request(
  method: 'POST' | 'DELETE' | 'PATCH',
  path: string,
  body: unknown,
  requestCookie: string | null = cookie,
): Promise<Result> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (requestCookie) headers.cookie = requestCookie;
  const response = await fetch(`${baseUrl}/api/v1${path}`, {
    method,
    headers,
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    text,
    body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
  };
}

const subscribe = (body: unknown, requestCookie?: string | null) =>
  request('POST', '/me/push-subscriptions', body, requestCookie);
const unsubscribe = (body: unknown, requestCookie?: string | null) =>
  request('DELETE', '/me/push-subscriptions', body, requestCookie);
const setting = (body: unknown, requestCookie?: string | null) =>
  request('PATCH', '/me/push-setting', body, requestCookie);

describe('POST /me/push-subscriptions (구독 저장 + 켜기)', () => {
  it('204 본문 없음, 구독 저장 → 켜기를 같은 tx로 호출해요', async () => {
    const result = await subscribe(SUBSCRIPTION);

    expect(result.status).toBe(204);
    expect(result.text).toBe('');
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(repository.saveSubscription).toHaveBeenCalledWith(fakeTx, USER_ID, SUBSCRIPTION);
    expect(repository.setPushEnabled).toHaveBeenCalledWith(fakeTx, USER_ID, true);
  });

  it('userId는 body가 아니라 쿠키에서 와요 — body에 userId를 넣으면 400', async () => {
    const result = await subscribe({ ...SUBSCRIPTION, userId: 999 });

    expect(result.status).toBe(400);
    expect(repository.saveSubscription).not.toHaveBeenCalled();
  });

  it('쿠키 없이 → 401', async () => {
    const result = await subscribe(SUBSCRIPTION, null);

    expect(result.status).toBe(401);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('정지 사용자 → 403 USER_SUSPENDED', async () => {
    const result = await subscribe(SUBSCRIPTION, suspendedCookie);

    expect(result.status).toBe(403);
    expect(result.body).toMatchObject({ code: 'USER_SUSPENDED' });
    expect(transaction).not.toHaveBeenCalled();
  });

  it('점검 중이면 → 503 MAINTENANCE', async () => {
    maintenanceFirst.mockResolvedValue({
      id: 1,
      isActive: true,
      startAt: null,
      endAt: null,
      message: null,
    });

    const result = await subscribe(SUBSCRIPTION);

    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ code: 'MAINTENANCE' });
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each([
    ['http 주소', { ...SUBSCRIPTION, endpoint: 'http://fcm.googleapis.com/x' }],
    ['p256dh 없음', { endpoint: SUBSCRIPTION.endpoint, auth: SUBSCRIPTION.auth }],
    ['빈 auth', { ...SUBSCRIPTION, auth: '' }],
    ['빈 body', {}],
  ])('잘못된 body는 400 VALIDATION_FAILED, DB까지 가지 않아요: %s', async (_name, body) => {
    const result = await subscribe(body);

    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(transaction).not.toHaveBeenCalled();
  });

  it('사용자가 없어서 켜기가 0행이면 404가 나가요(저장도 같이 취소돼요)', async () => {
    repository.setPushEnabled.mockResolvedValue(0);

    const result = await subscribe(SUBSCRIPTION);

    expect(result.status).toBe(404);
  });
});

describe('DELETE /me/push-subscriptions (이 브라우저 구독 삭제)', () => {
  it('204 본문 없음, 내 userId와 endpoint로 삭제해요', async () => {
    const result = await unsubscribe({ endpoint: SUBSCRIPTION.endpoint });

    expect(result.status).toBe(204);
    expect(result.text).toBe('');
    expect(repository.deleteSubscription).toHaveBeenCalledWith(USER_ID, SUBSCRIPTION.endpoint);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('지울 구독이 없어도(0행) 204예요', async () => {
    repository.deleteSubscription.mockResolvedValue(0);

    const result = await unsubscribe({ endpoint: SUBSCRIPTION.endpoint });

    expect(result.status).toBe(204);
  });

  it('정지 사용자도 지울 수 있어요(가드 S 없음)', async () => {
    const result = await unsubscribe({ endpoint: SUBSCRIPTION.endpoint }, suspendedCookie);

    expect(result.status).toBe(204);
    expect(repository.deleteSubscription).toHaveBeenCalledWith(SUSPENDED_ID, SUBSCRIPTION.endpoint);
  });

  it('쿠키 없이 → 401', async () => {
    const result = await unsubscribe({ endpoint: SUBSCRIPTION.endpoint }, null);

    expect(result.status).toBe(401);
    expect(repository.deleteSubscription).not.toHaveBeenCalled();
  });

  it('점검 중이면 → 503', async () => {
    maintenanceFirst.mockResolvedValue({
      id: 1,
      isActive: true,
      startAt: null,
      endAt: null,
      message: null,
    });

    const result = await unsubscribe({ endpoint: SUBSCRIPTION.endpoint });

    expect(result.status).toBe(503);
    expect(repository.deleteSubscription).not.toHaveBeenCalled();
  });

  it.each([
    ['endpoint 없음', {}],
    ['http 주소', { endpoint: 'http://fcm.googleapis.com/x' }],
    ['다른 필드', { endpoint: SUBSCRIPTION.endpoint, userId: 1 }],
  ])('잘못된 body는 400, DB까지 가지 않아요: %s', async (_name, body) => {
    const result = await unsubscribe(body);

    expect(result.status).toBe(400);
    expect(repository.deleteSubscription).not.toHaveBeenCalled();
  });
});

describe('PATCH /me/push-setting (알림 받기 켜기·끄기)', () => {
  it.each([true, false])('enabled=%s → 204, 값 그대로 저장해요', async (enabled) => {
    const result = await setting({ enabled });

    expect(result.status).toBe(204);
    expect(result.text).toBe('');
    expect(repository.setPushEnabled).toHaveBeenCalledWith(fakeTx, USER_ID, enabled);
  });

  it('구독 행은 건드리지 않아요', async () => {
    await setting({ enabled: false });

    expect(repository.saveSubscription).not.toHaveBeenCalled();
    expect(repository.deleteSubscription).not.toHaveBeenCalled();
  });

  it('쿠키 없이 → 401', async () => {
    const result = await setting({ enabled: true }, null);

    expect(result.status).toBe(401);
    expect(repository.setPushEnabled).not.toHaveBeenCalled();
  });

  it('정지 사용자 → 403 USER_SUSPENDED', async () => {
    const result = await setting({ enabled: true }, suspendedCookie);

    expect(result.status).toBe(403);
    expect(result.body).toMatchObject({ code: 'USER_SUSPENDED' });
    expect(repository.setPushEnabled).not.toHaveBeenCalled();
  });

  it.each([
    ['enabled 없음', {}],
    ['문자열 "true"', { enabled: 'true' }],
    ['null', { enabled: null }],
  ])('잘못된 body는 400, DB까지 가지 않아요: %s', async (_name, body) => {
    const result = await setting(body);

    expect(result.status).toBe(400);
    expect(repository.setPushEnabled).not.toHaveBeenCalled();
  });

  it('사용자가 없어서 0행이면 404', async () => {
    repository.setPushEnabled.mockResolvedValue(0);

    const result = await setting({ enabled: true });

    expect(result.status).toBe(404);
  });
});
