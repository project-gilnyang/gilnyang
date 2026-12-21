// 👤 담당: A — 가드를 "실제 서버처럼" 연결해서 시험 (DB만 가짜)
// 확인하는 것: ① AuthModule이 전역이라 다른 모듈이 imports 없이도 가드를 쓸 수 있는지(의존성 주입 연결)
//            ② 쿠키 → 가드 → 컨트롤러 → 오류 필터까지 이어서 응답이 정책대로 나오는지
// 한 요청이 지나는 길: HTTP → cookie-parser → MaintenanceGuard → AuthGuard → SuspendedUserGuard → 컨트롤러

import 'reflect-metadata';

import { Controller, Get, Global, Module, UseGuards, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../../auth/auth.module.js';
import { TokenService } from '../../auth/token.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import { ReqUser, type RequestUser } from '../decorators/req-user.decorator.js';
import { AllExceptionsFilter } from '../filters/http-exception.filter.js';
import { AdminAuthGuard } from './admin-auth.guard.js';
import { AuthGuard } from './auth.guard.js';
import { MaintenanceGuard } from './maintenance.guard.js';
import { OptionalAuthGuard } from './optional-auth.guard.js';
import { SuspendedUserGuard } from './suspended-user.guard.js';

// ── DB를 대신하는 가짜 (테스트마다 값을 바꿔요) ──
const users = new Map<number, RequestUser>([
  [1, { id: 1, role: 'BUTLER', status: 'ACTIVE' }],
  [2, { id: 2, role: 'BUTLER', status: 'SUSPENDED' }],
]);
let maintenance: unknown = null;

const fakePrisma = {
  db: {
    orm: {
      public: {
        User: { first: vi.fn(async ({ id }: { id: number }) => users.get(id) ?? null) },
        Admin: { first: vi.fn(async ({ id }: { id: number }) => (id === 5 ? { id: 5 } : null)) },
        MaintenanceSetting: { first: vi.fn(async () => maintenance) },
      },
    },
  },
};

@Global()
@Module({ providers: [{ provide: PrismaService, useValue: fakePrisma }], exports: [PrismaService] })
class FakePrismaModule {}

// ── 가드를 쓰는 "다른 담당의 모듈" 흉내. AuthModule을 imports에 넣지 않았어요. ──
@Controller('probe')
class UserProbeController {
  @Get('me')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  me(@ReqUser() user: RequestUser) {
    return user;
  }

  @Get('public')
  @UseGuards(MaintenanceGuard, OptionalAuthGuard)
  publicPage(@ReqUser() user?: RequestUser) {
    return { loggedIn: Boolean(user) };
  }
}

@Module({ controllers: [UserProbeController] })
class UserProbeModule {}

@Controller('probe')
class AdminProbeController {
  @Get('me')
  @UseGuards(MaintenanceGuard, AdminAuthGuard)
  me() {
    return { ok: true };
  }
}

@Module({ controllers: [AdminProbeController] })
class AdminProbeModule {}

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
    UserProbeModule,
    AdminProbeModule,
    RouterModule.register([
      { path: 'api/v1', children: [UserProbeModule] },
      { path: 'api/admin/v1', children: [AdminProbeModule] },
    ]),
  ],
})
class TestRootModule {}

describe('가드 연결 (쿠키 → 가드 → 컨트롤러 → 오류 필터)', () => {
  let app: INestApplication;
  let baseUrl: string;
  let tokens: TokenService;

  beforeAll(async () => {
    app = await NestFactory.create(TestRootModule, { logger: false });
    app.use(cookieParser());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.listen(0);
    baseUrl = await app.getUrl();
    tokens = app.get(TokenService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function call(path: string, cookie?: string) {
    const response = await fetch(`${baseUrl}${path}`, { headers: cookie ? { cookie } : {} });
    return { status: response.status, body: (await response.json()) as unknown };
  }

  const userCookie = (id: number) => `__Host-gn_at=${tokens.generateUserAccessToken(id)}`;
  const adminCookie = (id: number) => `__Host-gn_admin_at=${tokens.generateAdminAccessToken(id)}`;

  it('쿠키가 없으면 401 UNAUTHORIZED예요', async () => {
    maintenance = null;
    const result = await call('/api/v1/probe/me');

    expect(result.status).toBe(401);
    expect(result.body).toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('로그인 쿠키가 있으면 @ReqUser()로 사용자를 받아요 (모듈에 AuthModule을 넣지 않았는데도 동작)', async () => {
    maintenance = null;
    const result = await call('/api/v1/probe/me', userCookie(1));

    expect(result).toEqual({ status: 200, body: { id: 1, role: 'BUTLER', status: 'ACTIVE' } });
  });

  it('정지 사용자는 403 USER_SUSPENDED예요', async () => {
    maintenance = null;
    const result = await call('/api/v1/probe/me', userCookie(2));

    expect(result.status).toBe(403);
    expect(result.body).toMatchObject({ code: 'USER_SUSPENDED' });
  });

  it('비로그인도 볼 수 있는 API는 쿠키가 없어도 200이고, 로그인 여부를 알 수 있어요', async () => {
    maintenance = null;

    expect(await call('/api/v1/probe/public')).toEqual({ status: 200, body: { loggedIn: false } });
    expect(await call('/api/v1/probe/public', userCookie(1))).toEqual({
      status: 200,
      body: { loggedIn: true },
    });
    expect((await call('/api/v1/probe/public', userCookie(2))).status).toBe(403);
  });

  it('점검 중이면 인증보다 먼저 503 MAINTENANCE와 시각·문구를 줘요', async () => {
    maintenance = {
      isActive: true,
      startAt: new Date('2026-12-09T17:00:00.000Z'),
      endAt: new Date('2026-12-09T19:00:00.000Z'),
      message: '새벽 점검이에요.',
    };

    const result = await call('/api/v1/probe/me'); // 쿠키 없이도 401이 아니라 503

    expect(result.status).toBe(503);
    expect(result.body).toEqual({
      code: 'MAINTENANCE',
      startAt: '2026-12-10T02:00:00+09:00',
      endAt: '2026-12-10T04:00:00+09:00',
      message: '새벽 점검이에요.',
    });
  });

  it('어드민 API는 어드민 쿠키만 통과시키고, 점검 중에도 통과해요', async () => {
    // 위 테스트에서 점검 중으로 둔 상태 그대로예요.
    expect((await call('/api/admin/v1/probe/me', adminCookie(5))).status).toBe(200);
    expect((await call('/api/admin/v1/probe/me')).status).toBe(401);
    // 사용자 쿠키로는 어드민 API에 들어갈 수 없어요.
    expect((await call('/api/admin/v1/probe/me', userCookie(1))).status).toBe(401);
    // DB에 없는 운영자 id면 401이에요.
    expect((await call('/api/admin/v1/probe/me', adminCookie(99))).status).toBe(401);
  });
});
