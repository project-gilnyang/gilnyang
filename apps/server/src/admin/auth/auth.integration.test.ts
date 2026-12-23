// 👤 담당: A — 어드민 로그인·로그아웃·me 를 "실제 서버처럼" 연결해서 시험 (DB만 가짜)
// 확인하는 것: 본문 → (요청 제한·가드) → AdminAuthController → AdminAuthService → 쿠키 → 오류 필터 응답이 정책 01 §7.1 대로 나오는지
//   - 로그인 성공: 200 `{ id }` + 어드민 쿠키(`__Host-gn_admin_at`, 경로 `/`, 8시간)
//   - 로그인 실패(없는 이메일·틀린 비밀번호): 같은 401 + 정책 문구, 쿠키 없음
//   - me·logout: 어드민 쿠키가 있어야 하고 사용자 쿠키로는 401
//   - 요청 제한: 같은 IP 1분 5회 초과 시 429, 다른 IP는 영향 없음, 헤더 왼쪽의 가짜 IP로는 우회 불가
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-) 시험해요.

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../../auth/auth.module.js';
import { TokenService } from '../../auth/token.service.js';
import {
  ADMIN_LOGIN_RATE_LIMIT,
  TRUSTED_PROXY_HOPS,
} from '../../common/constants/auth-constant.js';
import { AllExceptionsFilter } from '../../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { PrismaService } from '../../database/prisma.service.js';
import { ADMIN_LOGIN_FAILED_MESSAGE } from './auth.service.js';
import { AdminAuthModule } from './auth.module.js';

const PASSWORD = 'correct-horse-battery';
const ADMIN = { id: 7, email: 'admin@example.com', passwordHash: bcrypt.hashSync(PASSWORD, 4) };

// ── DB를 대신하는 가짜 ──
const fakePrisma = {
  db: {
    orm: {
      public: {
        Admin: {
          first: vi.fn(async (where: { id?: number; email?: string }) =>
            where.id === ADMIN.id || where.email === ADMIN.email ? ADMIN : null,
          ),
        },
        User: { first: vi.fn(async () => null) },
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
    AdminAuthModule,
    RouterModule.register([{ path: 'api/admin/v1', children: [AdminAuthModule] }]),
  ],
})
class TestRootModule {}

// 요청 제한 횟수는 앱 안에 저장되므로, 시험 묶음마다 새 앱을 띄워서 서로 횟수를 나누지 않게 해요.
async function createApp() {
  const app = await NestFactory.create(TestRootModule, { logger: false });
  // main.ts와 같은 설정이에요.
  (app.getHttpAdapter().getInstance() as { set: (key: string, value: number) => void }).set(
    'trust proxy',
    TRUSTED_PROXY_HOPS,
  );
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(0);
  return { app, baseUrl: await app.getUrl() };
}

type Result = { status: number; body: unknown; setCookies: string[] };

async function send(
  baseUrl: string,
  method: 'GET' | 'POST',
  path: string,
  options: { cookie?: string; body?: unknown; ip?: string } = {},
): Promise<Result> {
  const headers: Record<string, string> = {};
  if (options.cookie) headers.cookie = options.cookie;
  if (options.ip) headers['x-forwarded-for'] = options.ip;
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? (JSON.parse(text) as unknown) : null,
    setCookies: response.headers.getSetCookie(),
  };
}

const ADMIN_COOKIE_NAME = '__Host-gn_admin_at';
const findAdminCookie = (setCookies: string[]) =>
  setCookies.find((cookie) => cookie.startsWith(`${ADMIN_COOKIE_NAME}=`));
// 삭제 쿠키는 만료 시각이 1970년이에요(Express clearCookie).
const isDeleted = (cookie?: string) => Boolean(cookie && /Expires=Thu, 01 Jan 1970/.test(cookie));

describe('어드민 A1 — /auth/login · /auth/logout · /auth/me (쿠키 → 컨트롤러 → 서비스 → 오류 필터)', () => {
  let app: INestApplication;
  let baseUrl: string;
  let tokens: TokenService;

  beforeAll(async () => {
    ({ app, baseUrl } = await createApp());
    tokens = app.get(TokenService);
  });

  afterAll(async () => {
    await app.close();
  });

  // 이 묶음의 로그인 요청은 5회를 넘지 않게 IP를 나눠서 보내요(요청 제한 시험은 아래 따로 있어요).
  let ipCounter = 0;
  const nextIp = () => `10.0.0.${++ipCounter}`;
  const login = (body: unknown) =>
    send(baseUrl, 'POST', '/api/admin/v1/auth/login', { body, ip: nextIp() });
  const adminCookie = (id: number) => `${ADMIN_COOKIE_NAME}=${tokens.generateAdminAccessToken(id)}`;

  describe('POST /auth/login', () => {
    it('맞는 이메일·비밀번호면 200 { id }와 어드민 쿠키(경로 /, 8시간, HttpOnly)를 줘요', async () => {
      const result = await login({ email: ADMIN.email, password: PASSWORD });

      expect(result.status).toBe(200);
      expect(result.body).toEqual({ id: 7 });
      const cookie = findAdminCookie(result.setCookies);
      expect(cookie).toBeDefined();
      expect(cookie).toContain('Path=/');
      expect(cookie).toContain('Max-Age=28800');
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('Secure');
      // 쿠키 값의 토큰이 운영자 id 7로 검증돼요.
      const token = decodeURIComponent((cookie ?? '').split(';')[0]!.split('=')[1]!);
      expect(tokens.verifyAdminAccessToken(token)?.adminId).toBe(7);
    });

    it('이메일 앞뒤 공백은 지우고 찾아요', async () => {
      const result = await login({ email: `  ${ADMIN.email}  `, password: PASSWORD });

      expect(result.status).toBe(200);
    });

    it('비밀번호가 틀리면 401과 정책 문구이고 쿠키가 없어요', async () => {
      const result = await login({ email: ADMIN.email, password: 'wrong-password' });

      expect(result.status).toBe(401);
      expect(result.body).toMatchObject({ message: ADMIN_LOGIN_FAILED_MESSAGE });
      expect(findAdminCookie(result.setCookies)).toBeUndefined();
    });

    it('없는 이메일도 같은 401·같은 본문이에요(계정이 있는지 알 수 없어요)', async () => {
      const wrongPassword = await login({ email: ADMIN.email, password: 'wrong-password' });
      const unknownEmail = await login({ email: 'nobody@example.com', password: PASSWORD });

      expect(unknownEmail.status).toBe(401);
      expect(unknownEmail.body).toEqual(wrongPassword.body);
      expect(findAdminCookie(unknownEmail.setCookies)).toBeUndefined();
    });

    it('비밀번호를 빼면 400 VALIDATION_FAILED예요', async () => {
      const result = await login({ email: ADMIN.email });

      expect(result.status).toBe(400);
      expect(result.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('정의되지 않은 필드를 보내면 400이에요', async () => {
      const result = await login({ email: ADMIN.email, password: PASSWORD, role: 'root' });

      expect(result.status).toBe(400);
    });
  });

  describe('GET /auth/me', () => {
    it('어드민 쿠키가 있으면 이메일을 줘요', async () => {
      const result = await send(baseUrl, 'GET', '/api/admin/v1/auth/me', {
        cookie: adminCookie(7),
      });

      expect(result.status).toBe(200);
      expect(result.body).toEqual({ email: ADMIN.email });
    });

    it('쿠키가 없으면 401이에요', async () => {
      const result = await send(baseUrl, 'GET', '/api/admin/v1/auth/me');

      expect(result.status).toBe(401);
    });

    it('DB에 없는 운영자의 토큰이면 401이에요', async () => {
      const result = await send(baseUrl, 'GET', '/api/admin/v1/auth/me', {
        cookie: adminCookie(999),
      });

      expect(result.status).toBe(401);
    });

    it('사용자 쿠키(__Host-gn_at)로는 통과하지 못해요', async () => {
      const userCookie = `__Host-gn_at=${tokens.generateUserAccessToken(1)}`;
      const result = await send(baseUrl, 'GET', '/api/admin/v1/auth/me', { cookie: userCookie });

      expect(result.status).toBe(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('어드민 쿠키가 있으면 204와 함께 쿠키를 지워요(경로 /)', async () => {
      const result = await send(baseUrl, 'POST', '/api/admin/v1/auth/logout', {
        cookie: adminCookie(7),
      });

      expect(result.status).toBe(204);
      const cookie = findAdminCookie(result.setCookies);
      expect(isDeleted(cookie)).toBe(true);
      expect(cookie).toContain('Path=/');
    });

    it('쿠키가 없으면 401이에요', async () => {
      const result = await send(baseUrl, 'POST', '/api/admin/v1/auth/logout');

      expect(result.status).toBe(401);
    });
  });
});

describe('어드민 로그인 요청 제한 (IP당 1분 5회)', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    ({ app, baseUrl } = await createApp());
  });

  afterAll(async () => {
    await app.close();
  });

  const wrongLogin = (ip: string) =>
    send(baseUrl, 'POST', '/api/admin/v1/auth/login', {
      body: { email: ADMIN.email, password: 'wrong-password' },
      ip,
    });

  it('한도(5회)까지는 401, 6번째부터 429 TOO_MANY_REQUESTS예요', async () => {
    const ip = '203.0.113.10';
    for (let i = 0; i < ADMIN_LOGIN_RATE_LIMIT.limit; i += 1) {
      expect((await wrongLogin(ip)).status).toBe(401);
    }

    const blocked = await wrongLogin(ip);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ code: 'TOO_MANY_REQUESTS' });
  });

  it('막힌 IP는 비밀번호가 맞아도 429예요(로그인 로직까지 가지 않아요)', async () => {
    const result = await send(baseUrl, 'POST', '/api/admin/v1/auth/login', {
      body: { email: ADMIN.email, password: PASSWORD },
      ip: '203.0.113.10',
    });

    expect(result.status).toBe(429);
    expect(findAdminCookie(result.setCookies)).toBeUndefined();
  });

  it('다른 IP는 영향이 없어요', async () => {
    const result = await wrongLogin('203.0.113.11');

    expect(result.status).toBe(401);
  });

  it('X-Forwarded-For 왼쪽에 가짜 IP를 바꿔 넣어도 오른쪽(믿는 값)으로 세서 우회할 수 없어요', async () => {
    const trustedIp = '203.0.113.12';
    for (let i = 0; i < ADMIN_LOGIN_RATE_LIMIT.limit; i += 1) {
      await wrongLogin(`198.51.100.${i + 1}, ${trustedIp}`);
    }

    const blocked = await wrongLogin(`198.51.100.99, ${trustedIp}`);

    expect(blocked.status).toBe(429);
  });

  it('다른 API(me)는 요청 제한을 받지 않아요', async () => {
    for (let i = 0; i < ADMIN_LOGIN_RATE_LIMIT.limit + 2; i += 1) {
      const result = await send(baseUrl, 'GET', '/api/admin/v1/auth/me', { ip: '203.0.113.13' });
      expect(result.status).toBe(401);
    }
  });
});
