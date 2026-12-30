// 👤 담당: A — OAuthLoginService(소셜 로그인 5단계) 시험 · 신규 가입 막기 시험 추가(2026-12-28)
// 확인하는 것: 재가입 차단 → 사용자 찾기/가입 → 쿠키 발급 → 이동 주소가 정책 01 §6.2 대로 나오는지
//   - TokenService·CookieService는 진짜를 쓰고(쿠키 이름·토큰 내용 확인), DB와 응답(res)만 가짜예요.
//   - 닉네임 생성(createAutoNickname)도 진짜를 쓰고, "이미 있는지"만 가짜 DB가 답해요.

import 'reflect-metadata';

import { JwtService } from '@nestjs/jwt';
import type { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../config/env.validation.js';
import { CookieService } from '../cookie.service.js';
import { TokenService } from '../token.service.js';
import { createRejoinBlockHash } from '../rejoin-block-hash.js';
import { OAuthLoginService } from './oauth-login.service.js';

// ── 시험용 가짜 설정(실제 키가 아니에요) ──
const SALT = 'test-salt-not-a-secret-0000000000';
const CONFIG: Record<string, unknown> = {
  JWT_USER_ACCESS_SECRET_KEY: 'a'.repeat(32),
  JWT_USER_REFRESH_SECRET_KEY: 'b'.repeat(32),
  JWT_ADMIN_ACCESS_SECRET_KEY: 'c'.repeat(32),
  JWT_USER_ACCESS_TTL_SECONDS: 1800,
  JWT_USER_REFRESH_TTL_SECONDS: 1209600,
  JWT_USER_REFRESH_MAX_LIFETIME_SECONDS: 7776000,
  JWT_ADMIN_ACCESS_TTL_SECONDS: 28800,
  AUTH_COOKIE_PREFIX_ENABLED: true,
  WITHDRAWAL_HASH_SALT: SALT,
};
const config = { get: (key: string) => CONFIG[key] } as unknown as ConfigService<Env, true>;

/** 가입 허용 설정만 바꾼 설정. NODE_ENV · SIGNUP_ENABLED가 없으면 기존 CONFIG와 같아요(개발로 봐서 열림). */
const configWith = (extra: Record<string, unknown>) =>
  ({ get: (key: string) => ({ ...CONFIG, ...extra })[key] }) as unknown as ConfigService<Env, true>;

// ── 가짜 DB 오류 (실제 SqlQueryError와 같은 필드: sqlState, constraint) ──
const uniqueError = (constraint: string) =>
  Object.assign(new Error('duplicate key'), { sqlState: '23505', constraint });
const NICKNAME_UNIQUE = uniqueError('uq_users_nickname_5c3b788e');
const SOCIAL_UNIQUE = uniqueError('uq_users_social_c26e0f28');

const FAKE_TX = { tx: true };
const REJOIN_BLOCKED_PATH = '/login?error=REJOIN_BLOCKED';
const SIGNUP_CLOSED_PATH = '/login?error=SIGNUP_CLOSED';

type FakeUser = { id: number; status: 'ACTIVE' | 'SUSPENDED' };
const activeUser: FakeUser = { id: 7, status: 'ACTIVE' };

function setup(serviceConfig: ConfigService<Env, true> = config) {
  const authRepository = {
    findActiveRejoinBlock: vi.fn(async (_hash: string, _now: Date): Promise<object | null> => null),
    findUserBySocial: vi.fn(
      async (_provider: string, _socialId: string): Promise<FakeUser | null> => null,
    ),
    isNicknameTaken: vi.fn(async (_nickname: string) => false),
    createUser: vi.fn(
      async (
        _tx: unknown,
        _input: { provider: string; socialId: string; nickname: string },
      ): Promise<FakeUser> => activeUser,
    ),
  };
  const prisma = {
    db: { transaction: vi.fn(async (callback: (tx: unknown) => unknown) => callback(FAKE_TX)) },
  };
  const tokenService = new TokenService(new JwtService(), config);
  const cookieService = new CookieService(config);
  const cookie = vi.fn();
  const res = { cookie } as unknown as Response;

  const service = new OAuthLoginService(
    prisma as never,
    authRepository as never,
    tokenService,
    cookieService,
    serviceConfig,
  );

  // res.cookie가 받은 값을 { 쿠키 이름: { value, options } } 로 모아 보기 쉽게 해요
  const cookies = () =>
    Object.fromEntries(
      cookie.mock.calls.map(([name, value, options]) => [
        name as string,
        { value: value as string, options },
      ]),
    );

  return { service, authRepository, prisma, tokenService, res, cookie, cookies };
}

const input = (res: Response, overrides: { returnTo?: string; socialId?: string } = {}) => ({
  provider: 'naver',
  socialId: overrides.socialId ?? 'naver-social-1',
  returnTo: overrides.returnTo ?? '/',
  res,
});

describe('OAuthLoginService.login', () => {
  let ctx: ReturnType<typeof setup>;

  beforeEach(() => {
    ctx = setup();
  });

  describe('① 재가입 차단 (정책 01 §5.4 · ⓪-2)', () => {
    it('유효한 차단이 있으면 차단 주소를 돌려주고 쿠키를 주지 않아요', async () => {
      ctx.authRepository.findActiveRejoinBlock.mockResolvedValue({ rejoinBlockHash: 'x' });

      const redirectTo = await ctx.service.login(input(ctx.res));

      expect(redirectTo).toBe(REJOIN_BLOCKED_PATH);
      expect(ctx.cookie).not.toHaveBeenCalled();
    });

    it('차단이면 사용자 조회·가입을 하지 않아요', async () => {
      ctx.authRepository.findActiveRejoinBlock.mockResolvedValue({ rejoinBlockHash: 'x' });

      await ctx.service.login(input(ctx.res));

      expect(ctx.authRepository.findUserBySocial).not.toHaveBeenCalled();
      expect(ctx.prisma.db.transaction).not.toHaveBeenCalled();
      expect(ctx.authRepository.createUser).not.toHaveBeenCalled();
    });

    it('SHA-256(provider:socialId+salt) 해시와 지금 시각으로 차단을 조회해요', async () => {
      const before = Date.now();
      await ctx.service.login(input(ctx.res, { socialId: 'abc123' }));

      const [hash, now] = ctx.authRepository.findActiveRejoinBlock.mock.calls[0]!;
      expect(hash).toBe(createRejoinBlockHash('naver', 'abc123', SALT));
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
      expect(now).toBeInstanceOf(Date);
      expect(now.getTime()).toBeGreaterThanOrEqual(before);
      expect(now.getTime()).toBeLessThanOrEqual(Date.now());
    });

    it('차단이 없으면(null) 로그인을 이어가요', async () => {
      ctx.authRepository.findUserBySocial.mockResolvedValue(activeUser);

      const redirectTo = await ctx.service.login(input(ctx.res));

      expect(redirectTo).not.toBe(REJOIN_BLOCKED_PATH);
      expect(ctx.cookie).toHaveBeenCalledTimes(2);
    });
  });

  describe('② 기존 회원', () => {
    beforeEach(() => {
      ctx.authRepository.findUserBySocial.mockResolvedValue(activeUser);
    });

    it('가입하지 않고(트랜잭션·createUser 없음) 그 사용자로 로그인해요', async () => {
      await ctx.service.login(input(ctx.res));

      expect(ctx.authRepository.findUserBySocial).toHaveBeenCalledWith('naver', 'naver-social-1');
      expect(ctx.prisma.db.transaction).not.toHaveBeenCalled();
      expect(ctx.authRepository.createUser).not.toHaveBeenCalled();
      expect(ctx.authRepository.isNicknameTaken).not.toHaveBeenCalled();
    });

    it('기본 returnTo("/")이면 홈으로 보내요', async () => {
      expect(await ctx.service.login(input(ctx.res))).toBe('/');
    });

    it('returnTo가 있으면 그 주소로 보내요 (위저드 Step 0)', async () => {
      expect(await ctx.service.login(input(ctx.res, { returnTo: '/cats/new' }))).toBe('/cats/new');
    });
  });

  describe('③ 정지 계정 (정책 01 §6.2 · ㊽-2)', () => {
    beforeEach(() => {
      ctx.authRepository.findUserBySocial.mockResolvedValue({ id: 9, status: 'SUSPENDED' });
    });

    it('/suspended 로 보내요', async () => {
      expect(await ctx.service.login(input(ctx.res))).toBe('/suspended');
    });

    it('returnTo가 있어도 무시하고 /suspended 로 보내요', async () => {
      expect(await ctx.service.login(input(ctx.res, { returnTo: '/cats/new' }))).toBe('/suspended');
    });

    it('쿠키는 발급해요 (㊽-2의 로그아웃 버튼이 로그인 쿠키를 요구해서)', async () => {
      await ctx.service.login(input(ctx.res));

      const cookies = ctx.cookies();
      expect(Object.keys(cookies).sort()).toEqual(['__Host-gn_at', '__Secure-gn_rt']);
      expect(ctx.tokenService.verifyUserAccessToken(cookies['__Host-gn_at']!.value)?.userId).toBe(
        9,
      );
    });
  });

  describe('④ 쿠키 발급 (정책 01 §6.3)', () => {
    beforeEach(() => {
      ctx.authRepository.findUserBySocial.mockResolvedValue(activeUser);
    });

    it('access·refresh 쿠키 2개를 운영과 같은 이름(접두사)으로 발급해요', async () => {
      await ctx.service.login(input(ctx.res));

      expect(Object.keys(ctx.cookies()).sort()).toEqual(['__Host-gn_at', '__Secure-gn_rt']);
    });

    it('두 토큰 모두 그 사용자의 id를 담아요', async () => {
      await ctx.service.login(input(ctx.res));

      const cookies = ctx.cookies();
      expect(ctx.tokenService.verifyUserAccessToken(cookies['__Host-gn_at']!.value)?.userId).toBe(
        7,
      );
      expect(
        ctx.tokenService.verifyUserRefreshToken(cookies['__Secure-gn_rt']!.value)?.userId,
      ).toBe(7);
    });

    it('refresh 토큰의 처음 로그인 시각(fia)은 지금이에요 (90일 상한의 시작)', async () => {
      const before = Math.floor(Date.now() / 1000);
      await ctx.service.login(input(ctx.res));

      const refresh = ctx.tokenService.verifyUserRefreshToken(
        ctx.cookies()['__Secure-gn_rt']!.value,
      );
      expect(refresh?.fia).toBeGreaterThanOrEqual(before);
      expect(refresh?.fia).toBeLessThanOrEqual(Math.floor(Date.now() / 1000));
    });

    it('쿠키는 httpOnly·secure·lax이고 refresh는 /api/v1/auth/refresh 경로에만 실려요', async () => {
      await ctx.service.login(input(ctx.res));

      const cookies = ctx.cookies();
      expect(cookies['__Host-gn_at']!.options).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
      });
      expect(cookies['__Secure-gn_rt']!.options).toMatchObject({
        httpOnly: true,
        secure: true,
        path: '/api/v1/auth/refresh',
      });
    });

    it('로그인해도 토큰에 role·status는 넣지 않아요', async () => {
      await ctx.service.login(input(ctx.res));

      const payload = ctx.tokenService.verifyUserAccessToken(ctx.cookies()['__Host-gn_at']!.value);
      expect(payload).not.toHaveProperty('role');
      expect(payload).not.toHaveProperty('status');
    });
  });

  describe('⑤ 신규 가입 (자동 닉네임 · 정책 01 §6.2)', () => {
    it('자동 닉네임으로 트랜잭션 안에서 사용자를 만들고 로그인시켜요', async () => {
      ctx.authRepository.createUser.mockResolvedValue({ id: 21, status: 'ACTIVE' });

      const redirectTo = await ctx.service.login(input(ctx.res, { returnTo: '/cats/new' }));

      expect(ctx.prisma.db.transaction).toHaveBeenCalledTimes(1);
      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(1);
      const [tx, created] = ctx.authRepository.createUser.mock.calls[0]!;
      expect(tx).toBe(FAKE_TX);
      expect(created.provider).toBe('naver');
      expect(created.socialId).toBe('naver-social-1');
      // 수식어+고양이 단어 (한글 3~6자), 겹치지 않으니 숫자는 없어요. 정책상 최대 10자
      expect(created.nickname).toMatch(/^[가-힣]{3,6}$/);
      expect(redirectTo).toBe('/cats/new');
      expect(
        ctx.tokenService.verifyUserAccessToken(ctx.cookies()['__Host-gn_at']!.value)?.userId,
      ).toBe(21);
    });

    it('닉네임이 이미 있는지 repository(DB)에 물어봐요', async () => {
      await ctx.service.login(input(ctx.res));

      const [, created] = ctx.authRepository.createUser.mock.calls[0]!;
      expect(ctx.authRepository.isNicknameTaken).toHaveBeenCalledWith(created.nickname);
    });

    it('닉네임이 겹치면 숫자를 붙여요 (2자리, 최대 10자)', async () => {
      ctx.authRepository.isNicknameTaken.mockResolvedValueOnce(true);

      await ctx.service.login(input(ctx.res));

      const [, created] = ctx.authRepository.createUser.mock.calls[0]!;
      expect(created.nickname).toMatch(/^[가-힣]{3,6}\d{2}$/);
      expect([...created.nickname].length).toBeLessThanOrEqual(10);
    });

    it('신규 가입자가 정지 상태일 수는 없으니 returnTo로 보내요', async () => {
      expect(await ctx.service.login(input(ctx.res))).toBe('/');
    });
  });

  describe('⑥ 가입 저장 중 닉네임 UNIQUE 충돌 (동시에 같은 닉네임을 가져간 경우)', () => {
    it('새 닉네임으로 다시 시도해서 가입해요 (시도마다 새 트랜잭션)', async () => {
      ctx.authRepository.createUser
        .mockRejectedValueOnce(NICKNAME_UNIQUE)
        .mockResolvedValueOnce({ id: 31, status: 'ACTIVE' });

      const redirectTo = await ctx.service.login(input(ctx.res));

      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(2);
      expect(ctx.prisma.db.transaction).toHaveBeenCalledTimes(2);
      expect(redirectTo).toBe('/');
      expect(
        ctx.tokenService.verifyUserAccessToken(ctx.cookies()['__Host-gn_at']!.value)?.userId,
      ).toBe(31);
    });

    it('재시도할 때마다 닉네임을 새로 만들어 DB에 물어봐요', async () => {
      ctx.authRepository.createUser
        .mockRejectedValueOnce(NICKNAME_UNIQUE)
        .mockResolvedValueOnce({ id: 31, status: 'ACTIVE' });

      await ctx.service.login(input(ctx.res));

      // 시도 1번당 닉네임 확인 1번 (모두 "없음"으로 답했으니 숫자 붙이기 없이 2번)
      expect(ctx.authRepository.isNicknameTaken).toHaveBeenCalledTimes(2);
    });

    it('3번 연속 겹치면 오류를 던지고 쿠키는 주지 않아요', async () => {
      ctx.authRepository.createUser.mockRejectedValue(NICKNAME_UNIQUE);

      await expect(ctx.service.login(input(ctx.res))).rejects.toThrow();

      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(3);
      expect(ctx.prisma.db.transaction).toHaveBeenCalledTimes(3);
      expect(ctx.cookie).not.toHaveBeenCalled();
    });

    it('2번 겹치고 3번째에 성공하면 가입돼요 (한계 직전)', async () => {
      ctx.authRepository.createUser
        .mockRejectedValueOnce(NICKNAME_UNIQUE)
        .mockRejectedValueOnce(NICKNAME_UNIQUE)
        .mockResolvedValueOnce({ id: 32, status: 'ACTIVE' });

      await ctx.service.login(input(ctx.res));

      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(3);
      expect(ctx.cookie).toHaveBeenCalledTimes(2);
    });
  });

  describe('⑦ 가입 저장 중 소셜 계정 UNIQUE 충돌 (같은 사람의 동시 요청)', () => {
    it('재시도하지 않고 방금 가입된 사용자로 로그인시켜요', async () => {
      // 처음 조회는 없음 → 저장하려니 충돌 → 다시 조회하니 그새 가입돼 있음
      ctx.authRepository.findUserBySocial
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 41, status: 'ACTIVE' });
      ctx.authRepository.createUser.mockRejectedValueOnce(SOCIAL_UNIQUE);

      const redirectTo = await ctx.service.login(input(ctx.res, { returnTo: '/cats/new' }));

      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(1);
      expect(ctx.authRepository.findUserBySocial).toHaveBeenCalledTimes(2);
      expect(redirectTo).toBe('/cats/new');
      expect(
        ctx.tokenService.verifyUserAccessToken(ctx.cookies()['__Host-gn_at']!.value)?.userId,
      ).toBe(41);
    });

    it('다시 조회해도 사용자가 없으면 원래 오류를 던져요', async () => {
      ctx.authRepository.createUser.mockRejectedValueOnce(SOCIAL_UNIQUE);

      await expect(ctx.service.login(input(ctx.res))).rejects.toBe(SOCIAL_UNIQUE);
      expect(ctx.cookie).not.toHaveBeenCalled();
    });
  });

  describe('⑧ 그 밖의 가입 오류는 숨기지 않고 던져요', () => {
    it('DB 연결 오류 같은 일반 오류는 재시도 없이 그대로 던져요', async () => {
      const dbDown = new Error('connection refused');
      ctx.authRepository.createUser.mockRejectedValueOnce(dbDown);

      await expect(ctx.service.login(input(ctx.res))).rejects.toBe(dbDown);

      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(1);
      expect(ctx.cookie).not.toHaveBeenCalled();
    });

    it('UNIQUE가 아닌 제약 위반(예: CHECK 23514)은 그대로 던져요', async () => {
      const checkError = Object.assign(new Error('check'), {
        sqlState: '23514',
        constraint: 'uq_users_nickname_x',
      });
      ctx.authRepository.createUser.mockRejectedValueOnce(checkError);

      await expect(ctx.service.login(input(ctx.res))).rejects.toBe(checkError);
      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(1);
    });

    it('모르는 UNIQUE 제약 이름이면 닉네임으로 착각하지 않고 던져요', async () => {
      const other = uniqueError('uq_users_something_else_123');
      ctx.authRepository.createUser.mockRejectedValueOnce(other);

      await expect(ctx.service.login(input(ctx.res))).rejects.toBe(other);
      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(1);
    });

    it('오류가 객체가 아니어도(문자열·null) 안전하게 그대로 던져요', async () => {
      ctx.authRepository.createUser.mockRejectedValueOnce('boom');
      await expect(ctx.service.login(input(ctx.res))).rejects.toBe('boom');

      ctx.authRepository.createUser.mockRejectedValueOnce(null);
      await expect(ctx.service.login(input(ctx.res))).rejects.toBeNull();
    });
  });
});

// 시행일(2027-01-27) 전 운영에서 팀 밖 신규 가입을 막아요(2026-12-28 사용자 결정, A 동의).
describe('OAuthLoginService.login — 신규 가입 막기 (SIGNUP_ENABLED · SIGNUP_CLOSED)', () => {
  const closed = () => setup(configWith({ NODE_ENV: 'development', SIGNUP_ENABLED: false }));

  it('닫혀 있으면 처음 보는 계정은 만들지 않고 쿠키 없이 SIGNUP_CLOSED로 보내요', async () => {
    const ctx = closed();

    const redirectTo = await ctx.service.login(input(ctx.res, { returnTo: '/guardian/verify' }));

    expect(redirectTo).toBe(SIGNUP_CLOSED_PATH);
    expect(ctx.cookie).not.toHaveBeenCalled();
    expect(ctx.prisma.db.transaction).not.toHaveBeenCalled();
    expect(ctx.authRepository.createUser).not.toHaveBeenCalled();
    expect(ctx.authRepository.isNicknameTaken).not.toHaveBeenCalled();
  });

  it('닫혀 있어도 기존 회원은 그대로 로그인해요', async () => {
    const ctx = closed();
    ctx.authRepository.findUserBySocial.mockResolvedValue(activeUser);

    const redirectTo = await ctx.service.login(input(ctx.res));

    expect(redirectTo).toBe('/');
    expect(ctx.cookie).toHaveBeenCalledTimes(2);
    expect(ctx.authRepository.createUser).not.toHaveBeenCalled();
  });

  it('닫혀 있어도 정지 계정은 그대로 /suspended 로 가요', async () => {
    const ctx = closed();
    ctx.authRepository.findUserBySocial.mockResolvedValue({ id: 8, status: 'SUSPENDED' });

    expect(await ctx.service.login(input(ctx.res))).toBe('/suspended');
  });

  it('재가입 차단이 가입 막기보다 먼저예요 (REJOIN_BLOCKED)', async () => {
    const ctx = closed();
    ctx.authRepository.findActiveRejoinBlock.mockResolvedValue({ rejoinBlockHash: 'x' });

    expect(await ctx.service.login(input(ctx.res))).toBe(REJOIN_BLOCKED_PATH);
  });

  it("'true'로 열면 운영에서도 처음 보는 계정이 가입해요 (시행일에 여는 경우)", async () => {
    const ctx = setup(configWith({ NODE_ENV: 'production', SIGNUP_ENABLED: true }));

    const redirectTo = await ctx.service.login(input(ctx.res));

    expect(redirectTo).toBe('/');
    expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(1);
  });

  it('설정이 없으면 운영(production)은 닫혀요', async () => {
    const ctx = setup(configWith({ NODE_ENV: 'production', SIGNUP_ENABLED: undefined }));

    expect(await ctx.service.login(input(ctx.res))).toBe(SIGNUP_CLOSED_PATH);
    expect(ctx.authRepository.createUser).not.toHaveBeenCalled();
  });

  it('설정이 없으면 개발 · 테스트는 열려요', async () => {
    for (const NODE_ENV of ['development', 'test']) {
      const ctx = setup(configWith({ NODE_ENV, SIGNUP_ENABLED: undefined }));

      expect(await ctx.service.login(input(ctx.res))).toBe('/');
      expect(ctx.authRepository.createUser).toHaveBeenCalledTimes(1);
    }
  });
});
