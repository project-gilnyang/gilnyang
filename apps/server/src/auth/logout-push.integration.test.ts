// 👤 담당: A — POST /auth/logout 이 "이 브라우저의 웹 푸시 구독"도 지우는지 실제 서버처럼 연결해서 시험 (DB만 가짜)
// 확인하는 것: 쿠키 → 가드 → 검증 파이프 → AuthController → AuthService → WebPushService → (가짜)DB, 응답과 쿠키
//   - body에 endpoint가 있으면 내 userId + endpoint로 구독 1개를 지우고 쿠키 2개를 삭제
//   - endpoint가 없거나 body가 없으면 구독은 건드리지 않고 쿠키만 삭제
//   - 구독 삭제가 실패해도 로그아웃은 204이고 쿠키는 지워짐(로그아웃이 막히면 안 돼요)
//   - 정지 사용자도 로그아웃(+구독 삭제) 가능, 쿠키 없으면 401, 잘못된 endpoint는 400(아무것도 안 지움)
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-, __Secure-) 시험해요.
// 미검증: 실제 DB에서의 삭제(여기서는 DB가 가짜예요).

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllExceptionsFilter } from '../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../common/pipes/validation.pipe.js';
import { PrismaService } from '../database/prisma.service.js';
import { AuthModule } from './auth.module.js';
import { TokenService } from './token.service.js';

const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/test-endpoint-1';

const users = new Map<number, { id: number; role: string; status: string }>([
  [1, { id: 1, role: 'BUTLER', status: 'ACTIVE' }],
  [2, { id: 2, role: 'BUTLER', status: 'SUSPENDED' }],
]);

// 구독 삭제: WebPushSubscription.where({ userId, endpoint }).deleteAndCount()
const deleteAndCount = vi.fn();
const subscriptionWhere = vi.fn(() => ({ deleteAndCount }));

const fakePrisma = {
  db: {
    orm: {
      public: {
        User: { first: vi.fn(async ({ id }: { id: number }) => users.get(id) ?? null) },
        MaintenanceSetting: { first: vi.fn(async () => null) }, // 점검 아님
        WebPushSubscription: { where: subscriptionWhere },
      },
    },
  },
};

@Global()
@Module({ providers: [{ provide: PrismaService, useValue: fakePrisma }], exports: [PrismaService] })
class FakePrismaModule {}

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
    RouterModule.register([{ path: 'api/v1', children: [AuthModule] }]),
  ],
})
class TestRootModule {}

describe('POST /auth/logout + 웹 푸시 구독 삭제', () => {
  let app: INestApplication;
  let baseUrl: string;
  let tokens: TokenService;

  beforeAll(async () => {
    app = await NestFactory.create(TestRootModule, { logger: false });
    app.use(cookieParser());
    app.useGlobalPipes(createValidationPipe());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.listen(0);
    baseUrl = await app.getUrl();
    tokens = app.get(TokenService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    deleteAndCount.mockResolvedValue(1);
  });

  async function logout(body?: unknown, cookie?: string) {
    const headers: Record<string, string> = {};
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers['content-type'] = 'application/json';
    const response = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: text ? (JSON.parse(text) as unknown) : null,
      setCookies: response.headers.getSetCookie(),
    };
  }

  const accessCookie = (id: number) => `__Host-gn_at=${tokens.generateUserAccessToken(id)}`;
  const findCookie = (setCookies: string[], name: string) =>
    setCookies.find((cookie) => cookie.startsWith(`${name}=`));
  // 삭제 쿠키는 만료 시각이 1970년이에요(Express clearCookie).
  const isDeleted = (cookie?: string) => Boolean(cookie && /Expires=Thu, 01 Jan 1970/.test(cookie));
  const expectBothCookiesDeleted = (setCookies: string[]) => {
    expect(isDeleted(findCookie(setCookies, '__Host-gn_at'))).toBe(true);
    expect(isDeleted(findCookie(setCookies, '__Secure-gn_rt'))).toBe(true);
  };

  it('endpoint를 보내면 내 userId + endpoint로 구독 1개를 지우고 쿠키 2개를 삭제해요', async () => {
    const result = await logout({ endpoint: ENDPOINT }, accessCookie(1));

    expect(result.status).toBe(204);
    expect(result.body).toBeNull();
    expect(subscriptionWhere).toHaveBeenCalledTimes(1);
    expect(subscriptionWhere).toHaveBeenCalledWith({ userId: 1, endpoint: ENDPOINT });
    expect(deleteAndCount).toHaveBeenCalledTimes(1);
    expectBothCookiesDeleted(result.setCookies);
  });

  it('body가 없으면 구독은 건드리지 않고 쿠키만 삭제해요(기존 동작 그대로)', async () => {
    const result = await logout(undefined, accessCookie(1));

    expect(result.status).toBe(204);
    expect(subscriptionWhere).not.toHaveBeenCalled();
    expectBothCookiesDeleted(result.setCookies);
  });

  it('body는 있는데 endpoint가 없어도 구독은 건드리지 않아요', async () => {
    const result = await logout({}, accessCookie(1));

    expect(result.status).toBe(204);
    expect(subscriptionWhere).not.toHaveBeenCalled();
    expectBothCookiesDeleted(result.setCookies);
  });

  it('지울 구독이 없어도(0행) 204이고 쿠키는 삭제돼요', async () => {
    deleteAndCount.mockResolvedValue(0);

    const result = await logout({ endpoint: ENDPOINT }, accessCookie(1));

    expect(result.status).toBe(204);
    expectBothCookiesDeleted(result.setCookies);
  });

  it('구독 삭제가 실패해도 로그아웃은 204이고 쿠키 2개가 삭제돼요', async () => {
    deleteAndCount.mockRejectedValue(new Error('db down'));

    const result = await logout({ endpoint: ENDPOINT }, accessCookie(1));

    expect(result.status).toBe(204);
    expectBothCookiesDeleted(result.setCookies);
  });

  it('정지 사용자도 로그아웃하면서 구독을 지울 수 있어요', async () => {
    const result = await logout({ endpoint: ENDPOINT }, accessCookie(2));

    expect(result.status).toBe(204);
    expect(subscriptionWhere).toHaveBeenCalledWith({ userId: 2, endpoint: ENDPOINT });
    expectBothCookiesDeleted(result.setCookies);
  });

  it('쿠키 없이 → 401이고 아무것도 지우지 않아요', async () => {
    const result = await logout({ endpoint: ENDPOINT });

    expect(result.status).toBe(401);
    expect(subscriptionWhere).not.toHaveBeenCalled();
  });

  it.each([
    ['http 주소', { endpoint: 'http://fcm.googleapis.com/x' }],
    ['주소가 아닌 값', { endpoint: 'not-a-url' }],
    ['숫자', { endpoint: 123 }],
    ['다른 필드(userId)', { endpoint: ENDPOINT, userId: 999 }],
  ])('잘못된 body는 400이고 구독도 쿠키도 건드리지 않아요: %s', async (_name, body) => {
    const result = await logout(body, accessCookie(1));

    expect(result.status).toBe(400);
    expect(subscriptionWhere).not.toHaveBeenCalled();
    expect(result.setCookies).toHaveLength(0);
  });
});
