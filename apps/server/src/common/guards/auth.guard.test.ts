// 👤 담당: A — AuthGuard·OptionalAuthGuard 시험
// 진짜 TokenService·CookieService로 토큰을 만들고 쿠키에 담아서 가드를 통과시켜 봐요(쿠키 이름·서명 키가 어긋나면 여기서 잡혀요).
// DB는 User.first만 가짜로 만들었어요.

import { ForbiddenException, type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CookieService } from '../../auth/cookie.service.js';
import { TokenService } from '../../auth/token.service.js';
import type { Env } from '../../config/env.validation.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { AuthRequest } from '../decorators/req-user.decorator.js';
import { AuthGuard } from './auth.guard.js';
import { OptionalAuthGuard } from './optional-auth.guard.js';

const USER_ACCESS_TTL = 30 * 60;
const START = new Date('2026-12-20T00:00:00.000Z');

// 시험용 가짜 값이에요(실제 키가 아니에요). 세 키는 서로 달라요.
const config = new ConfigService<Env, true>({
  JWT_USER_ACCESS_SECRET_KEY: 'a'.repeat(32),
  JWT_USER_REFRESH_SECRET_KEY: 'b'.repeat(32),
  JWT_ADMIN_ACCESS_SECRET_KEY: 'c'.repeat(32),
  JWT_USER_ACCESS_TTL_SECONDS: USER_ACCESS_TTL,
  JWT_USER_REFRESH_TTL_SECONDS: 14 * 24 * 60 * 60,
  JWT_USER_REFRESH_MAX_LIFETIME_SECONDS: 90 * 24 * 60 * 60,
  JWT_ADMIN_ACCESS_TTL_SECONDS: 8 * 60 * 60,
  AUTH_COOKIE_PREFIX_ENABLED: true,
});

const tokenService = new TokenService(new JwtService(), config);
const cookieService = new CookieService(config);

// 운영과 같은 쿠키 이름이에요(접두사 켬).
const USER_COOKIE = '__Host-gn_at';

const ACTIVE = { id: 7, role: 'BUTLER', status: 'ACTIVE' };
const GUARDIAN = { id: 8, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
const SUSPENDED = { id: 9, role: 'BUTLER', status: 'SUSPENDED' };
const WITHDRAWN = { id: 10, role: 'BUTLER', status: 'WITHDRAWN' };

function createPrisma(user: unknown) {
  const first = vi.fn().mockResolvedValue(user);
  const prisma = { db: { orm: { public: { User: { first } } } } } as unknown as PrismaService;
  return { prisma, first };
}

function createContext(cookies?: Record<string, string>) {
  const request = { cookies } as unknown as AuthRequest;
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { request, context };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('AuthGuard', () => {
  function createGuard(user: unknown) {
    const { prisma, first } = createPrisma(user);
    return { guard: new AuthGuard(tokenService, cookieService, prisma), first };
  }

  it('정상 쿠키면 DB에서 읽은 id·role·status를 request.user에 담고 통과해요', async () => {
    const { guard, first } = createGuard({ ...GUARDIAN, nickname: '수호집사' });
    const { request, context } = createContext({
      [USER_COOKIE]: tokenService.generateUserAccessToken(GUARDIAN.id),
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(first).toHaveBeenCalledWith({ id: GUARDIAN.id });
    // 필요한 세 값만 담아요(닉네임 등 다른 컬럼은 담지 않아요).
    expect(request.user).toEqual(GUARDIAN);
  });

  it('정지 사용자도 담아서 통과시켜요 (403은 SuspendedUserGuard가 내요)', async () => {
    const { guard } = createGuard(SUSPENDED);
    const { request, context } = createContext({
      [USER_COOKIE]: tokenService.generateUserAccessToken(SUSPENDED.id),
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(SUSPENDED);
  });

  it('쿠키가 없으면 DB를 읽지 않고 401이에요', async () => {
    const { guard, first } = createGuard(ACTIVE);

    await expect(guard.canActivate(createContext({}).context)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(guard.canActivate(createContext(undefined).context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(first).not.toHaveBeenCalled();
  });

  it('위조된 토큰은 DB를 읽지 않고 401이에요', async () => {
    const { guard, first } = createGuard(ACTIVE);

    await expect(
      guard.canActivate(createContext({ [USER_COOKIE]: 'not-a-token' }).context),
    ).rejects.toThrow(UnauthorizedException);
    expect(first).not.toHaveBeenCalled();
  });

  it('만료된 토큰은 401이에요', async () => {
    const { guard } = createGuard(ACTIVE);
    const { context } = createContext({
      [USER_COOKIE]: tokenService.generateUserAccessToken(ACTIVE.id),
    });

    // 유효 기간(30분) + 시계 여유(30초)를 지나요.
    vi.setSystemTime(new Date(START.getTime() + (USER_ACCESS_TTL + 60) * 1000));

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('어드민 토큰·refresh 토큰을 사용자 쿠키에 넣어도 401이에요 (서명 키가 달라요)', async () => {
    const { guard } = createGuard(ACTIVE);

    await expect(
      guard.canActivate(
        createContext({ [USER_COOKIE]: tokenService.generateAdminAccessToken(1) }).context,
      ),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      guard.canActivate(
        createContext({ [USER_COOKIE]: tokenService.generateUserRefreshToken(ACTIVE.id) }).context,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('토큰은 유효한데 사용자가 DB에 없으면 401이에요', async () => {
    const { guard } = createGuard(null);

    await expect(
      guard.canActivate(
        createContext({ [USER_COOKIE]: tokenService.generateUserAccessToken(404) }).context,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('탈퇴한 사용자는 토큰이 유효해도 401이에요', async () => {
    const { guard } = createGuard(WITHDRAWN);

    await expect(
      guard.canActivate(
        createContext({ [USER_COOKIE]: tokenService.generateUserAccessToken(WITHDRAWN.id) })
          .context,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('개발용 헤더(x-dev-user-id)로는 더 이상 로그인되지 않아요', async () => {
    const { guard, first } = createGuard(ACTIVE);
    const request = { cookies: {}, headers: { 'x-dev-user-id': '7' } } as unknown as AuthRequest;
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(first).not.toHaveBeenCalled();
  });
});

describe('OptionalAuthGuard', () => {
  function createGuard(user: unknown) {
    const { prisma, first } = createPrisma(user);
    return { guard: new OptionalAuthGuard(tokenService, cookieService, prisma), first };
  }

  it('정상 쿠키면 request.user에 담고 통과해요', async () => {
    const { guard } = createGuard(ACTIVE);
    const { request, context } = createContext({
      [USER_COOKIE]: tokenService.generateUserAccessToken(ACTIVE.id),
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(ACTIVE);
  });

  it('쿠키가 없으면 DB를 읽지 않고 user 없이 통과해요', async () => {
    const { guard, first } = createGuard(ACTIVE);
    const { request, context } = createContext({});

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toBeUndefined();
    expect(first).not.toHaveBeenCalled();
  });

  it('위조·만료 토큰은 로그인하지 않은 것으로 보고 user 없이 통과해요', async () => {
    const { guard } = createGuard(ACTIVE);
    const forged = createContext({ [USER_COOKIE]: 'not-a-token' });
    const expired = createContext({ [USER_COOKIE]: tokenService.generateUserAccessToken(7) });
    vi.setSystemTime(new Date(START.getTime() + (USER_ACCESS_TTL + 60) * 1000));

    await expect(guard.canActivate(forged.context)).resolves.toBe(true);
    await expect(guard.canActivate(expired.context)).resolves.toBe(true);
    expect(forged.request.user).toBeUndefined();
    expect(expired.request.user).toBeUndefined();
  });

  it('DB에 없거나 탈퇴한 사용자는 user 없이 통과해요', async () => {
    const missing = createContext({ [USER_COOKIE]: tokenService.generateUserAccessToken(404) });
    const withdrawn = createContext({
      [USER_COOKIE]: tokenService.generateUserAccessToken(WITHDRAWN.id),
    });

    await expect(createGuard(null).guard.canActivate(missing.context)).resolves.toBe(true);
    await expect(createGuard(WITHDRAWN).guard.canActivate(withdrawn.context)).resolves.toBe(true);
    expect(missing.request.user).toBeUndefined();
    expect(withdrawn.request.user).toBeUndefined();
  });

  it('정지 사용자는 403 USER_SUSPENDED예요', async () => {
    const { guard } = createGuard(SUSPENDED);
    const { context } = createContext({
      [USER_COOKIE]: tokenService.generateUserAccessToken(SUSPENDED.id),
    });

    const error = await guard.canActivate(context).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ForbiddenException);
    expect((error as ForbiddenException).getResponse()).toEqual({ code: 'USER_SUSPENDED' });
  });
});
