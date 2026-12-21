// 👤 담당: A — AdminAuthGuard 시험 (진짜 TokenService·CookieService, DB는 Admin.first만 가짜)

import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { CookieService } from '../../auth/cookie.service.js';
import { TokenService } from '../../auth/token.service.js';
import type { Env } from '../../config/env.validation.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { AuthRequest } from '../decorators/req-user.decorator.js';
import { AdminAuthGuard } from './admin-auth.guard.js';

// 시험용 가짜 값이에요(실제 키가 아니에요).
const config = new ConfigService<Env, true>({
  JWT_USER_ACCESS_SECRET_KEY: 'a'.repeat(32),
  JWT_USER_REFRESH_SECRET_KEY: 'b'.repeat(32),
  JWT_ADMIN_ACCESS_SECRET_KEY: 'c'.repeat(32),
  JWT_USER_ACCESS_TTL_SECONDS: 30 * 60,
  JWT_USER_REFRESH_TTL_SECONDS: 14 * 24 * 60 * 60,
  JWT_USER_REFRESH_MAX_LIFETIME_SECONDS: 90 * 24 * 60 * 60,
  JWT_ADMIN_ACCESS_TTL_SECONDS: 8 * 60 * 60,
  AUTH_COOKIE_PREFIX_ENABLED: true,
});
const tokenService = new TokenService(new JwtService(), config);
const cookieService = new CookieService(config);

const ADMIN_COOKIE = '__Host-gn_admin_at';
const USER_COOKIE = '__Host-gn_at';

function createGuard(admin: unknown) {
  const first = vi.fn().mockResolvedValue(admin);
  const prisma = { db: { orm: { public: { Admin: { first } } } } } as unknown as PrismaService;
  return { guard: new AdminAuthGuard(tokenService, cookieService, prisma), first };
}

function createContext(cookies?: Record<string, string>) {
  const request = { cookies } as unknown as AuthRequest;
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { request, context };
}

describe('AdminAuthGuard', () => {
  it('정상 어드민 쿠키면 request.admin에 id를 담고 통과해요', async () => {
    const { guard, first } = createGuard({ id: 3, email: 'admin@example.com' });
    const { request, context } = createContext({
      [ADMIN_COOKIE]: tokenService.generateAdminAccessToken(3),
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(first).toHaveBeenCalledWith({ id: 3 });
    // 이메일 등은 담지 않아요.
    expect(request.admin).toEqual({ id: 3 });
  });

  it('쿠키가 없으면 DB를 읽지 않고 401이에요', async () => {
    const { guard, first } = createGuard({ id: 3 });

    await expect(guard.canActivate(createContext({}).context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(first).not.toHaveBeenCalled();
  });

  it('위조된 토큰은 401이에요', async () => {
    const { guard } = createGuard({ id: 3 });

    await expect(
      guard.canActivate(createContext({ [ADMIN_COOKIE]: 'not-a-token' }).context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('사용자 토큰을 어드민 쿠키에 넣어도, 사용자 쿠키만 있어도 401이에요', async () => {
    const { guard, first } = createGuard({ id: 3 });
    const userToken = tokenService.generateUserAccessToken(3);

    await expect(
      guard.canActivate(createContext({ [ADMIN_COOKIE]: userToken }).context),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      guard.canActivate(createContext({ [USER_COOKIE]: userToken }).context),
    ).rejects.toThrow(UnauthorizedException);
    expect(first).not.toHaveBeenCalled();
  });

  it('토큰은 유효한데 운영자가 DB에 없으면 401이에요', async () => {
    const { guard } = createGuard(null);

    await expect(
      guard.canActivate(
        createContext({ [ADMIN_COOKIE]: tokenService.generateAdminAccessToken(99) }).context,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });
});
