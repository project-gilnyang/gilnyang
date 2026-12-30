// 👤 담당: A — POST /auth/refresh · /auth/logout 을 "실제 서버처럼" 연결해서 시험 (DB만 가짜)
// 확인하는 것: 쿠키 → (가드) → AuthController → AuthService → 쿠키 설정·삭제 → 오류 필터 응답이 정책 01 §6.3 대로 나오는지
//   - 실패(쿠키 없음·위조·90일 초과·없는 사용자·탈퇴)는 401 + 쿠키 2개 삭제
//   - 정지 계정은 403 USER_SUSPENDED + 쿠키 유지(Set-Cookie 없음)
//   - 성공하면 새 쿠키 2개, 새 refresh의 처음 로그인 시각(fia)은 그대로
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-, __Secure-) 시험해요.

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../database/prisma.service.js';
import { AllExceptionsFilter } from '../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../common/pipes/validation.pipe.js';
import { AuthModule } from './auth.module.js';
import { TokenService } from './token.service.js';

// ── DB를 대신하는 가짜 ──
const users = new Map<number, { id: number; role: string; status: string }>([
  [1, { id: 1, role: 'BUTLER', status: 'ACTIVE' }],
  [2, { id: 2, role: 'BUTLER', status: 'SUSPENDED' }],
  [3, { id: 3, role: 'BUTLER', status: 'WITHDRAWN' }],
]);

const fakePrisma = {
  db: {
    orm: {
      public: {
        User: { first: vi.fn(async ({ id }: { id: number }) => users.get(id) ?? null) },
        MaintenanceSetting: { first: vi.fn(async () => null) }, // 점검 아님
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

const DAY = 24 * 60 * 60;
const nowInSeconds = () => Math.floor(Date.now() / 1000);

describe('POST /auth/refresh · /auth/logout (쿠키 → 컨트롤러 → 서비스 → 오류 필터)', () => {
  let app: INestApplication;
  let baseUrl: string;
  let tokens: TokenService;

  beforeAll(async () => {
    app = await NestFactory.create(TestRootModule, { logger: false });
    app.use(cookieParser());
    // main.ts와 같게 전역 검증 파이프를 켜요. body 없는 요청(로그아웃)도 이 파이프가 빈 객체로 바꿔 줘요.
    app.useGlobalPipes(createValidationPipe());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.listen(0);
    baseUrl = await app.getUrl();
    tokens = app.get(TokenService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function post(path: string, cookie?: string) {
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: cookie ? { cookie } : {},
    });
    const text = await response.text();
    return {
      status: response.status,
      body: text ? (JSON.parse(text) as unknown) : null,
      setCookies: response.headers.getSetCookie(),
    };
  }

  const refreshCookie = (token: string) => `__Secure-gn_rt=${token}`;
  const accessCookie = (id: number) => `__Host-gn_at=${tokens.generateUserAccessToken(id)}`;
  const findCookie = (setCookies: string[], name: string) =>
    setCookies.find((cookie) => cookie.startsWith(`${name}=`));
  // 삭제 쿠키는 만료 시각이 1970년이에요(Express clearCookie).
  const isDeleted = (cookie?: string) => Boolean(cookie && /Expires=Thu, 01 Jan 1970/.test(cookie));

  function expectBothCookiesDeleted(setCookies: string[]) {
    const access = findCookie(setCookies, '__Host-gn_at');
    const refresh = findCookie(setCookies, '__Secure-gn_rt');
    expect(isDeleted(access)).toBe(true);
    expect(isDeleted(refresh)).toBe(true);
    expect(access).toContain('Path=/');
    expect(refresh).toContain('Path=/api/v1/auth/refresh');
  }

  describe('POST /auth/refresh', () => {
    it('refresh 쿠키가 없으면 401이고 쿠키 2개를 삭제해요', async () => {
      const result = await post('/api/v1/auth/refresh');

      expect(result.status).toBe(401);
      expect(result.body).toMatchObject({ code: 'UNAUTHORIZED' });
      expectBothCookiesDeleted(result.setCookies);
    });

    it('위조된 토큰이면 401이고 쿠키 2개를 삭제해요', async () => {
      const result = await post('/api/v1/auth/refresh', refreshCookie('not.a.real-token'));

      expect(result.status).toBe(401);
      expectBothCookiesDeleted(result.setCookies);
    });

    it('access 토큰을 refresh 자리에 넣어도(서명 키가 달라서) 401이에요', async () => {
      const result = await post(
        '/api/v1/auth/refresh',
        refreshCookie(tokens.generateUserAccessToken(1)),
      );

      expect(result.status).toBe(401);
      expectBothCookiesDeleted(result.setCookies);
    });

    it('처음 로그인부터 90일이 지났으면 401이고 쿠키 2개를 삭제해요', async () => {
      const old = tokens.generateUserRefreshToken(1, nowInSeconds() - 91 * DAY);
      const result = await post('/api/v1/auth/refresh', refreshCookie(old));

      expect(result.status).toBe(401);
      expectBothCookiesDeleted(result.setCookies);
    });

    it('DB에 없는 사용자면 401이고 쿠키 2개를 삭제해요', async () => {
      const result = await post(
        '/api/v1/auth/refresh',
        refreshCookie(tokens.generateUserRefreshToken(999)),
      );

      expect(result.status).toBe(401);
      expectBothCookiesDeleted(result.setCookies);
    });

    it('탈퇴한 사용자면 401이고 쿠키 2개를 삭제해요', async () => {
      const result = await post(
        '/api/v1/auth/refresh',
        refreshCookie(tokens.generateUserRefreshToken(3)),
      );

      expect(result.status).toBe(401);
      expectBothCookiesDeleted(result.setCookies);
    });

    it('정지 사용자는 403 USER_SUSPENDED이고 쿠키를 지우지도 새로 주지도 않아요', async () => {
      const result = await post(
        '/api/v1/auth/refresh',
        refreshCookie(tokens.generateUserRefreshToken(2)),
      );

      expect(result.status).toBe(403);
      expect(result.body).toMatchObject({ code: 'USER_SUSPENDED' });
      expect(result.setCookies).toEqual([]);
    });

    it('성공하면 204이고 새 쿠키 2개를 줘요(refresh는 경로가 /api/v1/auth/refresh)', async () => {
      const firstIssuedAt = nowInSeconds() - 5 * DAY;
      const old = tokens.generateUserRefreshToken(1, firstIssuedAt);
      const result = await post('/api/v1/auth/refresh', refreshCookie(old));

      expect(result.status).toBe(204);
      expect(result.body).toBeNull();

      const access = findCookie(result.setCookies, '__Host-gn_at');
      const refresh = findCookie(result.setCookies, '__Secure-gn_rt');
      expect(access).toBeDefined();
      expect(refresh).toBeDefined();
      expect(isDeleted(access)).toBe(false);
      expect(isDeleted(refresh)).toBe(false);
      expect(access).toContain('Path=/;');
      expect(refresh).toContain('Path=/api/v1/auth/refresh');
      expect(access).toContain('HttpOnly');
      expect(refresh).toContain('HttpOnly');
    });

    it('새 refresh 토큰의 처음 로그인 시각(fia)은 그대로예요(90일 상한이 늘어나지 않아요)', async () => {
      const firstIssuedAt = nowInSeconds() - 5 * DAY;
      const old = tokens.generateUserRefreshToken(1, firstIssuedAt);
      const result = await post('/api/v1/auth/refresh', refreshCookie(old));

      const refresh = findCookie(result.setCookies, '__Secure-gn_rt')!;
      const newToken = decodeURIComponent(refresh.split(';')[0].split('=')[1]);
      const payload = tokens.verifyUserRefreshToken(newToken);

      expect(payload).not.toBeNull();
      expect(payload!.userId).toBe(1);
      expect(payload!.fia).toBe(firstIssuedAt);
    });

    it('새 access 토큰은 같은 사용자의 것이에요', async () => {
      const result = await post(
        '/api/v1/auth/refresh',
        refreshCookie(tokens.generateUserRefreshToken(1)),
      );

      const access = findCookie(result.setCookies, '__Host-gn_at')!;
      const newToken = decodeURIComponent(access.split(';')[0].split('=')[1]);

      expect(tokens.verifyUserAccessToken(newToken)?.userId).toBe(1);
    });
  });

  describe('POST /auth/logout', () => {
    it('로그인한 사용자는 204이고 쿠키 2개를 삭제해요', async () => {
      const result = await post('/api/v1/auth/logout', accessCookie(1));

      expect(result.status).toBe(204);
      expect(result.body).toBeNull();
      expectBothCookiesDeleted(result.setCookies);
    });

    it('정지 사용자도 로그아웃할 수 있어요(㊽-2의 로그아웃 버튼)', async () => {
      const result = await post('/api/v1/auth/logout', accessCookie(2));

      expect(result.status).toBe(204);
      expectBothCookiesDeleted(result.setCookies);
    });

    it('로그인하지 않았으면 401이에요', async () => {
      const result = await post('/api/v1/auth/logout');

      expect(result.status).toBe(401);
      expect(result.body).toMatchObject({ code: 'UNAUTHORIZED' });
    });
  });
});
