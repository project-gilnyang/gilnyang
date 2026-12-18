import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../database/prisma.service.js';
import type { AuthRequest } from '../decorators/req-user.decorator.js';
import { AuthGuard } from './auth.guard.js';
import { DEV_USER, DEV_USER_HEADER, resolveDevUser } from './dev-user.js';
import { OptionalAuthGuard } from './optional-auth.guard.js';

// DB 없이 시험하려고 User.first만 가짜로 만든 PrismaService예요.
function createPrisma(user: unknown) {
  const first = vi.fn().mockResolvedValue(user);
  const prisma = { db: { orm: { public: { User: { first } } } } } as unknown as PrismaService;
  return { prisma, first };
}

// 헤더만 담은 가짜 요청과 실행 컨텍스트예요.
function createContext(headers: Record<string, string | undefined> = {}) {
  const request = { headers } as unknown as AuthRequest;
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { request, context };
}

const GUARDIAN = { id: 2, role: 'GUARDIAN_BUTLER', status: 'ACTIVE', nickname: '수호집사' };
const SUSPENDED = { id: 3, role: 'BUTLER', status: 'SUSPENDED', nickname: '정지' };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('resolveDevUser', () => {
  it('헤더가 없으면 DB를 조회하지 않고 DEV_USER 복사본을 돌려줘요', async () => {
    const { prisma, first } = createPrisma(null);

    const user = await resolveDevUser(prisma, undefined);

    expect(user).toEqual(DEV_USER);
    expect(user).not.toBe(DEV_USER);
    expect(first).not.toHaveBeenCalled();
  });

  it('헤더가 빈 문자열이어도 DEV_USER를 돌려줘요', async () => {
    const { prisma, first } = createPrisma(null);

    expect(await resolveDevUser(prisma, '')).toEqual(DEV_USER);
    expect(first).not.toHaveBeenCalled();
  });

  it('헤더 id로 DB를 조회해 id·role·status만 돌려줘요', async () => {
    const { prisma, first } = createPrisma(GUARDIAN);

    const user = await resolveDevUser(prisma, '2');

    expect(first).toHaveBeenCalledWith({ id: 2 });
    expect(user).toEqual({ id: 2, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' });
  });

  it('정지 사용자도 그대로 돌려줘요(403은 SuspendedUserGuard가 내요)', async () => {
    const { prisma } = createPrisma(SUSPENDED);

    expect(await resolveDevUser(prisma, '3')).toEqual({
      id: 3,
      role: 'BUTLER',
      status: 'SUSPENDED',
    });
  });

  it.each(['abc', '1.5', '2, 3', 'NaN'])('숫자(정수)가 아닌 헤더 %s는 401이에요', async (value) => {
    const { prisma, first } = createPrisma(GUARDIAN);

    await expect(resolveDevUser(prisma, value)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(first).not.toHaveBeenCalled();
  });

  it('DB에 없는 id면 401이에요', async () => {
    const { prisma } = createPrisma(null);

    await expect(resolveDevUser(prisma, '999')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe('AuthGuard', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'test');
  });

  it('헤더가 없으면 request.user에 DEV_USER를 담고 통과해요', async () => {
    const { prisma } = createPrisma(null);
    const { request, context } = createContext();

    await expect(new AuthGuard(prisma).canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(DEV_USER);
  });

  it('헤더가 있으면 DB의 사용자를 request.user에 담고 통과해요', async () => {
    const { prisma } = createPrisma(GUARDIAN);
    const { request, context } = createContext({ [DEV_USER_HEADER]: '2' });

    await expect(new AuthGuard(prisma).canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ id: 2, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' });
  });

  it('없는 id 헤더는 401이에요', async () => {
    const { prisma } = createPrisma(null);
    const { context } = createContext({ [DEV_USER_HEADER]: '999' });

    await expect(new AuthGuard(prisma).canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('production에서는 헤더가 있어도 401이고 DB를 조회하지 않아요', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { prisma, first } = createPrisma(GUARDIAN);
    const { request, context } = createContext({ [DEV_USER_HEADER]: '2' });

    await expect(new AuthGuard(prisma).canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(first).not.toHaveBeenCalled();
    expect(request.user).toBeUndefined();
  });
});

describe('OptionalAuthGuard', () => {
  it('헤더가 있으면 DB의 사용자를 담고 통과해요', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    const { prisma } = createPrisma(GUARDIAN);
    const { request, context } = createContext({ [DEV_USER_HEADER]: '2' });

    await expect(new OptionalAuthGuard(prisma).canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ id: 2, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' });
  });

  it('헤더가 없으면 DEV_USER를 담고 통과해요', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    const { prisma } = createPrisma(null);
    const { request, context } = createContext();

    await expect(new OptionalAuthGuard(prisma).canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(DEV_USER);
  });

  it('production에서는 사용자를 담지 않고 통과해요', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { prisma, first } = createPrisma(GUARDIAN);
    const { request, context } = createContext({ [DEV_USER_HEADER]: '2' });

    await expect(new OptionalAuthGuard(prisma).canActivate(context)).resolves.toBe(true);
    expect(request.user).toBeUndefined();
    expect(first).not.toHaveBeenCalled();
  });
});
