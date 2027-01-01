// 어드민 접속기록 HTTP 시험 (D21) — 진짜 서버처럼 연결해서 요청이 기록 한 줄이 되는 전체 경로를 확인
// 연결: 요청 → 접속기록 미들웨어 → (요청 제한·가드·컨트롤러·오류 필터) → 응답 → 한 줄 생성 → service(모으기) → sender.send
// - DB는 가짜, AWS 전송(sender.send)만 가짜. 가드·로그인·쿠키·오류 필터·Express는 진짜.
// - 확인하는 것: 어드민 API는 모든 요청이 기록되는지(거절·404·500 포함), 사용자 API는 기록되지 않는지,
//   운영자 id·실제 IP·상태·대상 id가 맞는지, 쿼리스트링·이메일·비밀번호가 남지 않는지, 기록 오류가 요청을 막지 않는지

import 'reflect-metadata';

import {
  Controller,
  Get,
  Global,
  Module,
  Param,
  UseGuards,
  type INestApplication,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { AuthModule } from '../../auth/auth.module.js';
import { TokenService } from '../../auth/token.service.js';
import { TRUSTED_PROXY_HOPS } from '../../common/constants/auth-constant.js';
import { AllExceptionsFilter } from '../../common/filters/http-exception.filter.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AdminAuthModule } from '../auth/auth.module.js';
import type { AdminAccessLogEntry } from './admin-access-log.format.js';
import { AdminAccessLogModule } from './admin-access-log.module.js';
import { AdminAccessLogSender } from './admin-access-log.sender.js';
import { AdminAccessLogService } from './admin-access-log.service.js';

const GROUP = '/gilnyang/test/admin-access';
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

// ── 시험용 어드민 API: 숫자 id가 있는 주소, 느린 응답, 서버 오류 ──
@Controller('users')
@UseGuards(AdminAuthGuard)
class FakeAdminUsersController {
  // 고정 주소는 :userId보다 먼저 등록
  @Get('slow')
  async slow() {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { ok: true };
  }

  @Get('boom')
  boom(): never {
    throw new Error('boom');
  }

  @Get(':userId')
  one(@Param('userId') userId: string) {
    return { userId };
  }
}

@Module({ controllers: [FakeAdminUsersController] })
class FakeAdminApiModule {}

// ── 시험용 사용자 API: 접속기록 대상이 아님을 확인 ──
@Controller('ping')
class FakeUserPingController {
  @Get()
  ping() {
    return { pong: true };
  }
}

@Module({ controllers: [FakeUserPingController] })
class FakeUserApiModule {}

@Module({
  imports: [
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
          ADMIN_ACCESS_LOG_GROUP: GROUP,
        }),
      ],
    }),
    FakePrismaModule,
    AuthModule,
    AdminAuthModule,
    FakeAdminApiModule,
    FakeUserApiModule,
    AdminAccessLogModule,
    RouterModule.register([
      { path: 'api/admin/v1', children: [AdminAuthModule, FakeAdminApiModule] },
      { path: 'api/v1', children: [FakeUserApiModule] },
    ]),
  ],
})
class TestRootModule {}

// main.ts와 같은 설정으로 앱을 띄움
async function createApp() {
  const app = await NestFactory.create(TestRootModule, { logger: false });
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

const ADMIN_COOKIE_NAME = '__Host-gn_admin_at';

describe('어드민 접속기록 — 요청 → 미들웨어 → 한 줄 → service → sender', () => {
  let app: INestApplication;
  let baseUrl: string;
  let tokens: TokenService;
  let service: AdminAccessLogService;

  // AWS 전송만 가짜. 어떤 묶음이 sender에 도착했는지 모아서 확인.
  const sendSpy = vi
    .spyOn(AdminAccessLogSender.prototype, 'send')
    .mockImplementation(async () => {});

  beforeAll(async () => {
    ({ app, baseUrl } = await createApp());
    tokens = app.get(TokenService);
    service = app.get(AdminAccessLogService);
  });

  afterAll(async () => {
    await app.close();
    sendSpy.mockRestore();
  });

  afterEach(() => {
    sendSpy.mockClear();
  });

  // 요청마다 다른 IP를 써서 로그인 요청 제한(IP당 1분 5회)이 서로 영향을 주지 않게 함
  let ipCounter = 0;
  const nextIp = () => `10.1.0.${++ipCounter}`;
  const adminCookie = (id: number) => `${ADMIN_COOKIE_NAME}=${tokens.generateAdminAccessToken(id)}`;

  async function request(
    method: 'GET' | 'POST',
    path: string,
    options: { cookie?: string; body?: unknown; ip?: string; signal?: AbortSignal } = {},
  ) {
    const headers: Record<string, string> = { 'x-forwarded-for': options.ip ?? nextIp() };
    if (options.cookie) headers.cookie = options.cookie;
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    return fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  }

  // 응답이 끝난 직후에 기록(close 이벤트)이 만들어지므로, 원하는 개수만큼 모일 때까지 잠깐씩 기다리며 전송을 재촉
  async function collectEntries(expected: number): Promise<AdminAccessLogEntry[]> {
    for (let attempt = 0; attempt < 100; attempt++) {
      await service.flush();
      const entries = sendSpy.mock.calls
        .flatMap(([, records]) => records)
        .map((record) => JSON.parse(record.message) as AdminAccessLogEntry);
      if (entries.length >= expected) return entries;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`기록 ${expected}건을 기다렸지만 도착하지 않음`);
  }

  describe('로그인한 요청', () => {
    it('운영자 id·실제 IP·방식·주소·상태가 한 줄로 기록되고, 로그 그룹이 맞다', async () => {
      const ip = '203.0.113.5';
      const response = await request('GET', '/api/admin/v1/auth/me', {
        cookie: adminCookie(7),
        ip,
      });
      expect(response.status).toBe(200);

      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({
        event: 'REQUEST',
        adminId: 7,
        ip,
        method: 'GET',
        path: '/api/admin/v1/auth/me',
        status: 200,
        targetIds: [],
      });
      expect(entry.time).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00$/);
      expect(sendSpy.mock.calls[0][0]).toBe(GROUP);
    });

    it('주소의 숫자 구간이 대상 id로 기록된다', async () => {
      await request('GET', '/api/admin/v1/users/123', { cookie: adminCookie(7) });
      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({
        adminId: 7,
        path: '/api/admin/v1/users/123',
        targetIds: [123],
      });
    });

    it('로그아웃(204)도 기록된다', async () => {
      const response = await request('POST', '/api/admin/v1/auth/logout', {
        cookie: adminCookie(7),
      });
      expect(response.status).toBe(204);
      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({ method: 'POST', status: 204, adminId: 7 });
    });

    it('서버 오류(500)도 기록된다', async () => {
      const response = await request('GET', '/api/admin/v1/users/boom', {
        cookie: adminCookie(7),
      });
      expect(response.status).toBe(500);
      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({ status: 500, adminId: 7 });
    });
  });

  describe('거절·존재하지 않는 주소 (접속 시도)', () => {
    it('로그인하지 않은 요청(401)도 운영자 id 없이 기록된다', async () => {
      const response = await request('GET', '/api/admin/v1/auth/me');
      expect(response.status).toBe(401);
      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({ event: 'REQUEST', adminId: null, status: 401 });
    });

    it('사용자용 쿠키로 어드민 API를 부른 요청(401)도 기록된다', async () => {
      const userCookie = `__Host-gn_at=${tokens.generateUserAccessToken(1)}`;
      await request('GET', '/api/admin/v1/auth/me', { cookie: userCookie });
      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({ adminId: null, status: 401 });
    });

    it('존재하지 않는 어드민 주소(404)도 기록된다', async () => {
      const response = await request('GET', '/api/admin/v1/nothing-here');
      expect(response.status).toBe(404);
      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({
        path: '/api/admin/v1/nothing-here',
        status: 404,
        adminId: null,
      });
    });

    it('/api/admin/v1 자체와 끝에 /가 붙은 주소(404)도 기록된다', async () => {
      await request('GET', '/api/admin/v1');
      await request('GET', '/api/admin/v1/');
      const entries = await collectEntries(2);
      expect(entries.map((e) => e.path).sort()).toEqual(['/api/admin/v1', '/api/admin/v1/']);
    });
  });

  describe('로그인 시도', () => {
    const login = (body: unknown, ip?: string) =>
      request('POST', '/api/admin/v1/auth/login', { body, ip });

    it('성공(200)은 LOGIN_SUCCESS로 기록된다', async () => {
      const response = await login({ email: ADMIN.email, password: PASSWORD });
      expect(response.status).toBe(200);
      const [entry] = await collectEntries(1);
      // 로그인 요청은 가드를 거치지 않지만, 로그인 서비스가 맡겨 둔 id로 어느 운영자가 로그인했는지 남음
      expect(entry).toMatchObject({
        event: 'LOGIN_SUCCESS',
        status: 200,
        method: 'POST',
        adminId: ADMIN.id,
      });
    });

    it('실패(401)는 LOGIN_FAILED로 기록되고 운영자 id가 없다', async () => {
      const response = await login({ email: ADMIN.email, password: 'wrong-password' });
      expect(response.status).toBe(401);
      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({ event: 'LOGIN_FAILED', status: 401, adminId: null });
    });

    it('요청 제한(429)은 LOGIN_BLOCKED로 기록된다', async () => {
      const ip = nextIp();
      for (let i = 0; i < 5; i++) {
        await login({ email: ADMIN.email, password: 'wrong-password' }, ip);
      }
      const blocked = await login({ email: ADMIN.email, password: 'wrong-password' }, ip);
      expect(blocked.status).toBe(429);

      const entries = await collectEntries(6);
      expect(entries.map((e) => e.event)).toEqual([
        'LOGIN_FAILED',
        'LOGIN_FAILED',
        'LOGIN_FAILED',
        'LOGIN_FAILED',
        'LOGIN_FAILED',
        'LOGIN_BLOCKED',
      ]);
      expect(entries.every((e) => e.ip === ip)).toBe(true);
    });

    it('대소문자·끝의 /가 다른 로그인 주소로 틀려도 LOGIN_FAILED로 기록된다', async () => {
      const response = await request('POST', '/API/Admin/V1/auth/login/', {
        body: { email: ADMIN.email, password: 'wrong-password' },
      });
      expect(response.status).toBe(401);
      const [entry] = await collectEntries(1);
      expect(entry.event).toBe('LOGIN_FAILED');
    });

    it('이메일·비밀번호는 기록 어디에도 남지 않는다', async () => {
      await login({ email: ADMIN.email, password: PASSWORD });
      await login({ email: 'secret-person@example.com', password: 'my-secret-password' });
      const entries = await collectEntries(2);
      const text = JSON.stringify(entries) + JSON.stringify(sendSpy.mock.calls);
      for (const secret of [ADMIN.email, 'secret-person', PASSWORD, 'my-secret-password']) {
        expect(text).not.toContain(secret);
      }
    });
  });

  describe('개인정보', () => {
    it('쿼리스트링(검색어)은 기록되지 않는다', async () => {
      await request('GET', '/api/admin/v1/users/5?q=비밀닉네임&token=abc123', {
        cookie: adminCookie(7),
      });
      const entries = await collectEntries(1);
      expect(entries[0].path).toBe('/api/admin/v1/users/5');
      const text = JSON.stringify(sendSpy.mock.calls);
      expect(text).not.toContain('비밀닉네임');
      expect(text).not.toContain('abc123');
      expect(text).not.toContain(encodeURIComponent('비밀닉네임'));
    });

    it('쿠키(토큰) 값은 기록되지 않는다', async () => {
      const cookie = adminCookie(7);
      await request('GET', '/api/admin/v1/auth/me', { cookie });
      await collectEntries(1);
      expect(JSON.stringify(sendSpy.mock.calls)).not.toContain(cookie.split('=')[1]);
    });
  });

  describe('기록 대상', () => {
    it('사용자 API(/api/v1/*)는 기록하지 않는다', async () => {
      const user = await request('GET', '/api/v1/ping');
      expect(user.status).toBe(200);
      // 사용자 요청이 기록된다면 이 어드민 요청보다 먼저 도착하므로 개수·주소로 구분됨
      await request('GET', '/api/admin/v1/auth/me', { cookie: adminCookie(7) });
      const entries = await collectEntries(1);
      await new Promise((resolve) => setTimeout(resolve, 50));
      const all = (await collectEntries(1)).map((e) => e.path);
      expect(entries).toHaveLength(1);
      expect(all).toEqual(['/api/admin/v1/auth/me']);
    });

    it('응답을 받기 전에 클라이언트가 연결을 끊어도 기록된다', async () => {
      const controller = new AbortController();
      const pending = request('GET', '/api/admin/v1/users/slow', {
        cookie: adminCookie(7),
        signal: controller.signal,
      }).catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 50));
      controller.abort();
      await pending;

      const [entry] = await collectEntries(1);
      expect(entry).toMatchObject({ method: 'GET', path: '/api/admin/v1/users/slow', adminId: 7 });
    });
  });

  describe('기록 오류가 요청을 막지 않는다', () => {
    it('기록 처리가 던져도 응답은 정상이고 서버는 살아 있다', async () => {
      const recordSpy = vi.spyOn(service, 'record').mockImplementationOnce(() => {
        throw new Error('record failed');
      });

      const response = await request('GET', '/api/admin/v1/auth/me', { cookie: adminCookie(7) });
      expect(response.status).toBe(200);
      await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1));

      // 이후 요청은 계속 정상 처리·기록됨
      const next = await request('GET', '/api/admin/v1/auth/me', { cookie: adminCookie(7) });
      expect(next.status).toBe(200);
      const entries = await collectEntries(1);
      expect(entries).toHaveLength(1);
      recordSpy.mockRestore();
    });
  });
});
