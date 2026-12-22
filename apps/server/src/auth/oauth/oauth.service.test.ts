// 👤 담당: A — OAuthService(소셜 로그인 시작·콜백) 시험
// 진짜: OAuthStateService(state·PKCE), CookieService(임시 쿠키 이름·옵션)
// 가짜: 네이버·카카오 호출(NaverClient · KakaoClient), 로그인 서비스(OAuthLoginService), 응답(res)/요청(req)
// "시작 → 콜백"을 이어서 돌려서, 시작이 만든 쿠키·state가 콜백 검증을 통과하는지까지 확인해요.

import 'reflect-metadata';

import { createHash } from 'node:crypto';
import { Logger, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../config/env.validation.js';
import { CookieService } from '../cookie.service.js';
import { KakaoClient } from './kakao.client.js';
import { NaverClient } from './naver.client.js';
import { OAuthLoginService } from './oauth-login.service.js';
import { OAuthStateService } from './oauth-state.service.js';
import { OAuthService } from './oauth.service.js';

// ── 시험용 가짜 설정(실제 키가 아니에요) ──
const CONFIG: Record<string, unknown> = {
  OAUTH_STATE_SECRET: 's'.repeat(40),
  AUTH_COOKIE_PREFIX_ENABLED: true,
  JWT_USER_ACCESS_TTL_SECONDS: 1800,
  JWT_USER_REFRESH_TTL_SECONDS: 1209600,
  JWT_ADMIN_ACCESS_TTL_SECONDS: 28800,
};
const config = { get: (key: string) => CONFIG[key] } as unknown as ConfigService<Env, true>;

const VERIFIER_COOKIE = '__Secure-gn_oauth_v';
const NONCE_COOKIE = '__Secure-gn_oauth_n';
const LOGIN_FAILED = '/login?error=LOGIN_FAILED';

function setup() {
  const stateService = new OAuthStateService(config);
  const cookieService = new CookieService(config);
  const naverClient = {
    buildAuthorizeUrl: vi.fn(
      ({ state, codeChallenge }: { state: string; codeChallenge: string }) =>
        `https://naver.example/authorize?state=${state}&challenge=${codeChallenge}`,
    ),
    fetchSocialId: vi.fn(
      async (_input: { code: string; state: string; codeVerifier: string }) => 'naver-social-1',
    ),
  };
  const kakaoClient = {
    buildAuthorizeUrl: vi.fn(
      ({ state, codeChallenge }: { state: string; codeChallenge: string }) =>
        `https://kakao.example/authorize?state=${state}&challenge=${codeChallenge}`,
    ),
    fetchSocialId: vi.fn(
      async (_input: { code: string; state: string; codeVerifier: string }) => '1234567890',
    ),
  };
  const loginService = {
    login: vi.fn(async (_input: unknown): Promise<string> => '/'),
  };
  const service = new OAuthService(
    naverClient as unknown as NaverClient,
    kakaoClient as unknown as KakaoClient,
    stateService,
    cookieService,
    loginService as unknown as OAuthLoginService,
  );

  const makeRes = () => {
    const cookie = vi.fn();
    const clearCookie = vi.fn();
    return { res: { cookie, clearCookie } as unknown as Response, cookie, clearCookie };
  };
  const makeReq = (cookies: Record<string, string>) => ({ cookies }) as unknown as Request;

  // "로그인 시작"을 실행하고, 브라우저가 가지고 돌아올 값(쿠키·state·challenge)을 모아 줘요
  const begin = (returnTo: unknown = '/', provider = 'naver') => {
    const { res, cookie } = makeRes();
    const authorizeUrl = service.startLogin({ provider, returnTo, res });
    const cookies = Object.fromEntries(
      cookie.mock.calls.map(([name, value]) => [name, value]),
    ) as Record<string, string>;
    const client = provider === 'kakao' ? kakaoClient : naverClient;
    const { state, codeChallenge } = client.buildAuthorizeUrl.mock.calls.at(-1)![0];
    return { authorizeUrl, cookies, state, codeChallenge, startCookieCalls: cookie.mock.calls };
  };

  const callback = (
    query: { code?: unknown; state?: unknown; error?: unknown },
    cookies: Record<string, string>,
    provider = 'naver',
  ) => {
    const out = makeRes();
    const redirectTo = service.handleCallback({
      provider,
      query,
      req: makeReq(cookies),
      res: out.res,
    });
    return { redirectTo, ...out };
  };

  return { service, naverClient, kakaoClient, loginService, begin, callback, makeRes };
}

describe('OAuthService', () => {
  let ctx: ReturnType<typeof setup>;
  let errorLog: ReturnType<typeof vi.spyOn>;
  let warnLog: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    ctx = setup();
    errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    warnLog = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('start (로그인 시작)', () => {
    it('네이버 로그인 주소를 돌려줘요', () => {
      const { authorizeUrl, state, codeChallenge } = ctx.begin();

      expect(authorizeUrl).toBe(
        `https://naver.example/authorize?state=${state}&challenge=${codeChallenge}`,
      );
    });

    it('임시 쿠키 2개(verifier·nonce)를 심어요', () => {
      const { cookies, startCookieCalls } = ctx.begin();

      expect(startCookieCalls).toHaveLength(2);
      expect(Object.keys(cookies).sort()).toEqual([NONCE_COOKIE, VERIFIER_COOKIE]);
      expect(cookies[VERIFIER_COOKIE]).toMatch(/^[A-Za-z0-9_-]{43}$/);
    });

    it('네이버에는 verifier를 보내지 않고, 그 SHA-256 해시(challenge)만 보내요', () => {
      const { authorizeUrl, cookies, codeChallenge } = ctx.begin();
      const verifier = cookies[VERIFIER_COOKIE]!;

      expect(codeChallenge).toBe(createHash('sha256').update(verifier).digest('base64url'));
      expect(authorizeUrl).not.toContain(verifier);
      expect(authorizeUrl).not.toContain(cookies[NONCE_COOKIE]!);
    });

    it('부를 때마다 새 state·verifier·nonce를 만들어요', () => {
      const first = ctx.begin();
      const second = ctx.begin();

      expect(first.state).not.toBe(second.state);
      expect(first.cookies[VERIFIER_COOKIE]).not.toBe(second.cookies[VERIFIER_COOKIE]);
      expect(first.cookies[NONCE_COOKIE]).not.toBe(second.cookies[NONCE_COOKIE]);
    });

    it('naver·kakao가 아닌 provider는 404이고 쿠키를 심지 않아요', () => {
      for (const provider of ['google', '', 'NAVER', 'KAKAO']) {
        const { res, cookie } = ctx.makeRes();

        expect(() => ctx.service.startLogin({ provider, returnTo: '/', res })).toThrow(
          NotFoundException,
        );
        expect(cookie).not.toHaveBeenCalled();
      }
      expect(ctx.naverClient.buildAuthorizeUrl).not.toHaveBeenCalled();
      expect(ctx.kakaoClient.buildAuthorizeUrl).not.toHaveBeenCalled();
    });
  });

  describe('카카오 (provider = kakao)', () => {
    it('시작: 카카오 로그인 주소를 돌려주고 네이버 클라이언트는 쓰지 않아요', () => {
      const { authorizeUrl, state, codeChallenge, startCookieCalls } = ctx.begin('/', 'kakao');

      expect(authorizeUrl).toBe(
        `https://kakao.example/authorize?state=${state}&challenge=${codeChallenge}`,
      );
      expect(startCookieCalls).toHaveLength(2);
      expect(ctx.naverClient.buildAuthorizeUrl).not.toHaveBeenCalled();
    });

    it('콜백: 카카오에 code·verifier를 보내 회원번호를 받고, 로그인 서비스에는 provider를 kakao로 넘겨요', async () => {
      const { cookies, state } = ctx.begin('/cats/new', 'kakao');

      const { redirectTo, res } = ctx.callback({ code: 'code-k', state }, cookies, 'kakao');

      expect(await redirectTo).toBe('/');
      expect(ctx.kakaoClient.fetchSocialId).toHaveBeenCalledWith({
        code: 'code-k',
        state,
        codeVerifier: cookies[VERIFIER_COOKIE],
      });
      expect(ctx.naverClient.fetchSocialId).not.toHaveBeenCalled();
      expect(ctx.loginService.login).toHaveBeenCalledWith({
        provider: 'kakao',
        socialId: '1234567890',
        returnTo: '/cats/new',
        res,
      });
    });

    it('네이버로 시작한 state를 카카오 콜백에 쓰면 거절하고 카카오에 code를 보내지 않아요', async () => {
      const { cookies, state } = ctx.begin('/', 'naver');

      const { redirectTo } = ctx.callback({ code: 'c', state }, cookies, 'kakao');

      expect(await redirectTo).toBe(LOGIN_FAILED);
      expect(ctx.kakaoClient.fetchSocialId).not.toHaveBeenCalled();
      expect(ctx.loginService.login).not.toHaveBeenCalled();
    });

    it('카카오 화면에서 취소하면(error=access_denied) 안내 없이 /login으로 보내요', async () => {
      const { cookies } = ctx.begin('/', 'kakao');

      const { redirectTo } = ctx.callback({ error: 'access_denied' }, cookies, 'kakao');

      expect(await redirectTo).toBe('/login');
      expect(ctx.kakaoClient.fetchSocialId).not.toHaveBeenCalled();
    });

    it('카카오 호출이 실패하면 /login?error=LOGIN_FAILED로 보내요', async () => {
      const { cookies, state } = ctx.begin('/', 'kakao');
      ctx.kakaoClient.fetchSocialId.mockRejectedValue(new Error('kakao down'));

      const { redirectTo } = ctx.callback({ code: 'c', state }, cookies, 'kakao');

      expect(await redirectTo).toBe(LOGIN_FAILED);
      expect(ctx.loginService.login).not.toHaveBeenCalled();
    });
  });

  describe('handleCallback — 성공 (시작 → 콜백 한 바퀴)', () => {
    it('네이버에 code·state·verifier를 보내 소셜 아이디를 받고, 로그인 서비스가 정한 주소로 보내요', async () => {
      const { cookies, state } = ctx.begin();
      ctx.loginService.login.mockResolvedValue('/');

      const { redirectTo, res } = ctx.callback({ code: 'code-1', state }, cookies);

      expect(await redirectTo).toBe('/');
      expect(ctx.naverClient.fetchSocialId).toHaveBeenCalledWith({
        code: 'code-1',
        state,
        codeVerifier: cookies[VERIFIER_COOKIE],
      });
      expect(ctx.loginService.login).toHaveBeenCalledWith({
        provider: 'naver',
        socialId: 'naver-social-1',
        returnTo: '/',
        res,
      });
    });

    it('시작 때 받은 returnTo를 로그인 서비스에 그대로 넘겨요', async () => {
      const { cookies, state } = ctx.begin('/cats/new');

      await ctx.callback({ code: 'c', state }, cookies).redirectTo;

      expect(ctx.loginService.login).toHaveBeenCalledWith(
        expect.objectContaining({ returnTo: '/cats/new' }),
      );
    });

    it('이상한 returnTo(외부 주소)는 시작 때 홈으로 바뀌어서 넘어가요', async () => {
      for (const evil of ['//evil.example', 'https://evil.example', '/\\evil', 123, ['/a', '/b']]) {
        ctx = setup();
        const { cookies, state } = ctx.begin(evil);

        await ctx.callback({ code: 'c', state }, cookies).redirectTo;

        expect(ctx.loginService.login).toHaveBeenCalledWith(
          expect.objectContaining({ returnTo: '/' }),
        );
      }
    });

    it('로그인 서비스가 돌려준 주소(/suspended, 재가입 차단 등)를 바꾸지 않고 돌려줘요', async () => {
      for (const target of ['/suspended', '/login?error=REJOIN_BLOCKED', '/cats/new']) {
        ctx = setup();
        ctx.loginService.login.mockResolvedValue(target);
        const { cookies, state } = ctx.begin();

        expect(await ctx.callback({ code: 'c', state }, cookies).redirectTo).toBe(target);
      }
    });

    it('임시 쿠키 2개를 읽자마자 지워요 (심을 때와 같은 이름)', async () => {
      const { cookies, state } = ctx.begin();

      const { redirectTo, clearCookie } = ctx.callback({ code: 'c', state }, cookies);
      await redirectTo;

      expect(clearCookie.mock.calls.map((c) => c[0]).sort()).toEqual([
        NONCE_COOKIE,
        VERIFIER_COOKIE,
      ]);
    });

    it('state 유효 시간 10분 안이면 통과해요', async () => {
      vi.useFakeTimers();
      const { cookies, state } = ctx.begin();
      vi.advanceTimersByTime(9 * 60 * 1000);

      expect(await ctx.callback({ code: 'c', state }, cookies).redirectTo).toBe('/');
    });
  });

  describe('handleCallback — 사용자가 취소', () => {
    it('?error= 가 오면 /login (안내 없이)으로 보내고 네이버·로그인 서비스는 부르지 않아요', async () => {
      const { cookies, state } = ctx.begin();

      const { redirectTo } = ctx.callback({ error: 'access_denied', state }, cookies);

      expect(await redirectTo).toBe('/login');
      expect(ctx.naverClient.fetchSocialId).not.toHaveBeenCalled();
      expect(ctx.loginService.login).not.toHaveBeenCalled();
    });

    it('취소해도 임시 쿠키는 지워요', async () => {
      const { cookies, state } = ctx.begin();

      const { redirectTo, clearCookie } = ctx.callback({ error: 'access_denied', state }, cookies);
      await redirectTo;

      expect(clearCookie).toHaveBeenCalledTimes(2);
    });
  });

  describe('handleCallback — 실패는 모두 /login?error=LOGIN_FAILED', () => {
    const expectFailure = async (
      result: ReturnType<ReturnType<typeof setup>['callback']>,
      { naverCalled = false }: { naverCalled?: boolean } = {},
    ) => {
      expect(await result.redirectTo).toBe(LOGIN_FAILED);
      expect(ctx.loginService.login).not.toHaveBeenCalled();
      expect(result.cookie).not.toHaveBeenCalled(); // 로그인 쿠키도 안 줘요
      expect(result.clearCookie).toHaveBeenCalledTimes(2); // 임시 쿠키는 지워요
      expect(ctx.naverClient.fetchSocialId.mock.calls.length > 0).toBe(naverCalled);
    };

    it('쿠키가 하나도 없으면 (다른 브라우저·만료)', async () => {
      const { state } = ctx.begin();

      await expectFailure(ctx.callback({ code: 'c', state }, {}));
    });

    it('verifier 쿠키만 없으면', async () => {
      const { cookies, state } = ctx.begin();
      delete cookies[VERIFIER_COOKIE];

      await expectFailure(ctx.callback({ code: 'c', state }, cookies));
    });

    it('nonce 쿠키만 없으면', async () => {
      const { cookies, state } = ctx.begin();
      delete cookies[NONCE_COOKIE];

      await expectFailure(ctx.callback({ code: 'c', state }, cookies));
    });

    it('code가 없거나 비었거나 배열이면 (네이버에 묻지 않아요)', async () => {
      for (const code of [undefined, '', ['a', 'b'], 123, null]) {
        ctx = setup();
        const { cookies, state } = ctx.begin();

        await expectFailure(ctx.callback({ code, state }, cookies));
      }
    });

    it('state가 없거나 비었거나 배열이면', async () => {
      for (const state of [undefined, '', ['a', 'b'], 123]) {
        ctx = setup();
        const { cookies } = ctx.begin();

        await expectFailure(ctx.callback({ code: 'c', state }, cookies));
      }
    });

    it('state를 한 글자라도 바꾸면 (위조)', async () => {
      const { cookies, state } = ctx.begin();
      const tampered = `${state.slice(0, -1)}${state.endsWith('A') ? 'B' : 'A'}`;

      await expectFailure(ctx.callback({ code: 'c', state: tampered }, cookies));
    });

    it('다른 로그인 시도의 쿠키를 가져와 쓰면 (nonce 불일치)', async () => {
      const mine = ctx.begin();
      const other = ctx.begin();

      await expectFailure(
        ctx.callback(
          { code: 'c', state: mine.state },
          { ...mine.cookies, [NONCE_COOKIE]: other.cookies[NONCE_COOKIE]! },
        ),
      );
    });

    it('다른 로그인 시도의 verifier를 쓰면 (challenge 짝이 안 맞음)', async () => {
      const mine = ctx.begin();
      const other = ctx.begin();

      await expectFailure(
        ctx.callback(
          { code: 'c', state: mine.state },
          { ...mine.cookies, [VERIFIER_COOKIE]: other.cookies[VERIFIER_COOKIE]! },
        ),
      );
    });

    it('state가 10분을 넘기면 (만료)', async () => {
      vi.useFakeTimers();
      const { cookies, state } = ctx.begin();
      vi.advanceTimersByTime(10 * 60 * 1000 + 1000);

      await expectFailure(ctx.callback({ code: 'c', state }, cookies));
    });

    it('네이버 호출이 실패하면 (로그인 서비스는 부르지 않아요)', async () => {
      const { cookies, state } = ctx.begin();
      ctx.naverClient.fetchSocialId.mockRejectedValue(new Error('naver down'));

      await expectFailure(ctx.callback({ code: 'c', state }, cookies), { naverCalled: true });
    });

    it('로그인 서비스(가입·DB)가 실패하면', async () => {
      const { cookies, state } = ctx.begin();
      ctx.loginService.login.mockRejectedValue(
        Object.assign(new Error('db down'), { sqlState: '08006' }),
      );

      const result = ctx.callback({ code: 'c', state }, cookies);

      expect(await result.redirectTo).toBe(LOGIN_FAILED);
      expect(result.clearCookie).toHaveBeenCalledTimes(2);
    });

    it('state를 검증하기 전에는 code를 네이버로 보내지 않아요', async () => {
      const { cookies } = ctx.begin();

      await ctx.callback({ code: 'secret-code', state: 'x.y' }, cookies).redirectTo;

      expect(ctx.naverClient.fetchSocialId).not.toHaveBeenCalled();
    });

    it('naver·kakao가 아닌 provider는 404이고 로그인 서비스는 부르지 않아요', async () => {
      const { cookies, state } = ctx.begin();

      await expect(
        ctx.callback({ code: 'c', state }, cookies, 'google').redirectTo,
      ).rejects.toThrow(NotFoundException);
      expect(ctx.loginService.login).not.toHaveBeenCalled();
      expect(ctx.naverClient.fetchSocialId).not.toHaveBeenCalled();
      expect(ctx.kakaoClient.fetchSocialId).not.toHaveBeenCalled();
    });
  });

  describe('실패 로그에 비밀이 남지 않아요', () => {
    it('일반 오류는 종류와 SQL 상태 코드만 남기고 메시지·code·state는 남기지 않아요', async () => {
      const { cookies, state } = ctx.begin();
      ctx.loginService.login.mockRejectedValue(
        Object.assign(new Error('INSERT INTO users VALUES (secret-social-id)'), {
          sqlState: '08006',
        }),
      );

      await ctx.callback({ code: 'secret-code', state }, cookies).redirectTo;

      const logged = errorLog.mock.calls.flat().join(' ');
      expect(logged).toContain('sqlState=08006');
      expect(logged).not.toContain('secret-social-id');
      expect(logged).not.toContain('secret-code');
      expect(logged).not.toContain(state);
      expect(logged).not.toContain(cookies[VERIFIER_COOKIE]!);
    });

    it('네이버 호출 실패(HttpException)는 고정 문구만 warn으로 남겨요', async () => {
      const { cookies, state } = ctx.begin();
      const { UnauthorizedException } = await import('@nestjs/common');
      ctx.naverClient.fetchSocialId.mockRejectedValue(
        new UnauthorizedException('로그인에 실패했어요. 다시 시도해 주세요.'),
      );

      await ctx.callback({ code: 'secret-code', state }, cookies).redirectTo;

      const logged = warnLog.mock.calls.flat().join(' ');
      expect(logged).toContain('401');
      expect(logged).not.toContain('secret-code');
      expect(errorLog).not.toHaveBeenCalled();
    });
  });
});
