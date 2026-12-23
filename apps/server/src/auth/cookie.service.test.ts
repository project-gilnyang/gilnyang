// 👤 담당: A — CookieService 의 "소셜 로그인 임시 쿠키" 3개 함수 시험 (정책에 없는 값이라 사용자와 정한 규칙을 확인해요)
//   setOAuthCookies · getOAuthCookies · clearOAuthCookies
//   - 이름: __Secure-gn_oauth_v / __Secure-gn_oauth_n (로컬 HTTP에서는 접두사 없이)
//   - 옵션: HttpOnly · SameSite=Lax · 경로 /api/v1/auth/oauth · 10분, 접두사를 켜면 Secure
// 먼저 가짜 res 로 이름·값·옵션을 보고, 마지막에 진짜 Express 서버로 "심기 → 돌려받기 → 지우기" 한 바퀴를 확인해요.

import 'reflect-metadata';

import { Controller, Get, Inject, Module, Req, Res, type INestApplication } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import type { Request, Response } from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.validation.js';
import { CookieService } from './cookie.service.js';

const makeService = (prefixEnabled: boolean) =>
  new CookieService({
    get: (key: string) =>
      ({
        AUTH_COOKIE_PREFIX_ENABLED: prefixEnabled,
        JWT_USER_ACCESS_TTL_SECONDS: 1800,
        JWT_USER_REFRESH_TTL_SECONDS: 1209600,
        JWT_ADMIN_ACCESS_TTL_SECONDS: 28800,
      })[key],
  } as unknown as ConfigService<Env, true>);

const fakeRes = () => {
  const cookie = vi.fn();
  const clearCookie = vi.fn();
  return { res: { cookie, clearCookie } as unknown as Response, cookie, clearCookie };
};

const TEN_MINUTES_MS = 10 * 60 * 1000;
const OAUTH_PATH = '/api/v1/auth/oauth';
const VALUES = { codeVerifier: 'verifier-value', transactionNonce: 'nonce-value' };

describe('CookieService 소셜 로그인 임시 쿠키', () => {
  describe('setOAuthCookies', () => {
    it('접두사를 켜면 __Secure- 이름으로 두 값을 담아요', () => {
      const { res, cookie } = fakeRes();
      makeService(true).setOAuthCookies(res, VALUES);

      expect(cookie).toHaveBeenCalledTimes(2);
      expect(cookie.mock.calls[0]!.slice(0, 2)).toEqual(['__Secure-gn_oauth_v', 'verifier-value']);
      expect(cookie.mock.calls[1]!.slice(0, 2)).toEqual(['__Secure-gn_oauth_n', 'nonce-value']);
    });

    it('verifier 쿠키에 nonce 값이, nonce 쿠키에 verifier 값이 바뀌어 들어가지 않아요', () => {
      const { res, cookie } = fakeRes();
      makeService(true).setOAuthCookies(res, { codeVerifier: 'AAA', transactionNonce: 'BBB' });

      const byName = Object.fromEntries(cookie.mock.calls.map(([name, value]) => [name, value]));
      expect(byName['__Secure-gn_oauth_v']).toBe('AAA');
      expect(byName['__Secure-gn_oauth_n']).toBe('BBB');
    });

    it('두 쿠키 모두 HttpOnly · Secure · Lax · 경로 /api/v1/auth/oauth · 10분이에요', () => {
      const { res, cookie } = fakeRes();
      makeService(true).setOAuthCookies(res, VALUES);

      for (const call of cookie.mock.calls) {
        expect(call[2]).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          path: OAUTH_PATH,
          maxAge: TEN_MINUTES_MS,
        });
      }
    });

    it('접두사를 끄면(로컬 HTTP) 접두사 없는 이름이고 Secure도 꺼요', () => {
      const { res, cookie } = fakeRes();
      makeService(false).setOAuthCookies(res, VALUES);

      expect(cookie.mock.calls.map((c) => c[0])).toEqual(['gn_oauth_v', 'gn_oauth_n']);
      for (const call of cookie.mock.calls) {
        expect(call[2]).toMatchObject({ secure: false, httpOnly: true, sameSite: 'lax' });
      }
    });

    it('로그인 쿠키(gn_at·gn_rt)와 이름이 겹치지 않아요', () => {
      const { res, cookie } = fakeRes();
      makeService(true).setOAuthCookies(res, VALUES);

      const names = cookie.mock.calls.map((c) => String(c[0]));
      expect(names.some((n) => n.includes('gn_at') || n.includes('gn_rt'))).toBe(false);
    });

    it('__Host- 는 쓰지 않아요 (경로를 /로 고정해서 이 경로 제한과 함께 쓸 수 없어요)', () => {
      const { res, cookie } = fakeRes();
      makeService(true).setOAuthCookies(res, VALUES);

      expect(cookie.mock.calls.every((c) => !String(c[0]).startsWith('__Host-'))).toBe(true);
    });
  });

  describe('getOAuthCookies', () => {
    const reqWith = (cookies: Record<string, string> | undefined) =>
      ({ cookies }) as unknown as Request;

    it('이름에 맞는 두 쿠키 값을 읽어요', () => {
      const result = makeService(true).getOAuthCookies(
        reqWith({ '__Secure-gn_oauth_v': 'V', '__Secure-gn_oauth_n': 'N' }),
      );

      expect(result).toEqual({ codeVerifier: 'V', transactionNonce: 'N' });
    });

    it('쿠키가 없으면 각각 null이에요', () => {
      expect(makeService(true).getOAuthCookies(reqWith({}))).toEqual({
        codeVerifier: null,
        transactionNonce: null,
      });
    });

    it('cookie-parser가 없어서 req.cookies 자체가 없어도 오류 없이 null이에요', () => {
      expect(makeService(true).getOAuthCookies(reqWith(undefined))).toEqual({
        codeVerifier: null,
        transactionNonce: null,
      });
    });

    it('하나만 있으면 있는 것만 읽고 나머지는 null이에요', () => {
      const result = makeService(true).getOAuthCookies(reqWith({ '__Secure-gn_oauth_n': 'N' }));

      expect(result).toEqual({ codeVerifier: null, transactionNonce: 'N' });
    });

    it('접두사를 켠 서비스는 접두사 없는 이름의 쿠키를 읽지 않아요', () => {
      const result = makeService(true).getOAuthCookies(
        reqWith({ gn_oauth_v: 'V', gn_oauth_n: 'N' }),
      );

      expect(result).toEqual({ codeVerifier: null, transactionNonce: null });
    });

    it('접두사를 끈 서비스는 접두사 없는 이름의 쿠키를 읽어요', () => {
      const result = makeService(false).getOAuthCookies(
        reqWith({ gn_oauth_v: 'V', gn_oauth_n: 'N' }),
      );

      expect(result).toEqual({ codeVerifier: 'V', transactionNonce: 'N' });
    });

    it('로그인 쿠키(gn_at)는 OAuth 쿠키로 읽지 않아요', () => {
      const result = makeService(true).getOAuthCookies(reqWith({ '__Host-gn_at': 'token' }));

      expect(result).toEqual({ codeVerifier: null, transactionNonce: null });
    });
  });

  describe('clearOAuthCookies', () => {
    it('심을 때와 같은 이름·경로·Secure로 두 쿠키를 지워요', () => {
      const { res, clearCookie } = fakeRes();
      makeService(true).clearOAuthCookies(res);

      expect(clearCookie).toHaveBeenCalledTimes(2);
      expect(clearCookie.mock.calls.map((c) => c[0])).toEqual([
        '__Secure-gn_oauth_v',
        '__Secure-gn_oauth_n',
      ]);
      for (const call of clearCookie.mock.calls) {
        expect(call[1]).toMatchObject({
          path: OAUTH_PATH,
          secure: true,
          httpOnly: true,
          sameSite: 'lax',
        });
      }
    });

    it('접두사를 끄면 접두사 없는 이름을 지워요', () => {
      const { res, clearCookie } = fakeRes();
      makeService(false).clearOAuthCookies(res);

      expect(clearCookie.mock.calls.map((c) => c[0])).toEqual(['gn_oauth_v', 'gn_oauth_n']);
      for (const call of clearCookie.mock.calls) {
        expect(call[1]).toMatchObject({ path: OAUTH_PATH, secure: false });
      }
    });

    it('로그인 쿠키는 건드리지 않아요', () => {
      const { res, clearCookie } = fakeRes();
      makeService(true).clearOAuthCookies(res);

      expect(clearCookie.mock.calls.some((c) => String(c[0]).includes('gn_at'))).toBe(false);
      expect(clearCookie.mock.calls.some((c) => String(c[0]).includes('gn_rt'))).toBe(false);
    });
  });

  // ── 진짜 Nest(Express) 서버로 한 바퀴: 응답 헤더(Set-Cookie)가 실제로 어떤 글자로 나가는지도 봐요 ──
  describe('진짜 서버: 심기 → 돌려받기 → 지우기', () => {
    const service = makeService(true);
    const received: unknown[] = [];

    // 시험용 작은 컨트롤러: 세 함수를 각각 한 번씩 불러요
    @Controller()
    class ProbeController {
      constructor(@Inject(CookieService) private readonly cookies: CookieService) {}

      @Get('set')
      set(@Res() res: Response) {
        this.cookies.setOAuthCookies(res, VALUES);
        res.end();
      }

      @Get('read')
      read(@Req() req: Request, @Res() res: Response) {
        received.push(this.cookies.getOAuthCookies(req));
        res.end();
      }

      @Get('clear')
      clear(@Res() res: Response) {
        this.cookies.clearOAuthCookies(res);
        res.end();
      }
    }

    @Module({
      controllers: [ProbeController],
      providers: [{ provide: CookieService, useValue: service }],
    })
    class ProbeModule {}

    let app: INestApplication;
    let baseUrl: string;

    beforeAll(async () => {
      app = await NestFactory.create(ProbeModule, { logger: false });
      app.use(cookieParser());
      await app.listen(0);
      baseUrl = await app.getUrl();
    });

    afterAll(async () => {
      await app.close();
    });

    it('Set-Cookie 헤더에 이름·경로·HttpOnly·Secure·SameSite=Lax·Max-Age=600이 실려요', async () => {
      const response = await fetch(`${baseUrl}/set`);
      const setCookies = response.headers.getSetCookie();

      expect(setCookies).toHaveLength(2);
      for (const [index, name, value] of [
        [0, '__Secure-gn_oauth_v', 'verifier-value'],
        [1, '__Secure-gn_oauth_n', 'nonce-value'],
      ] as const) {
        const header = setCookies[index]!;
        expect(header.startsWith(`${name}=${value}`)).toBe(true);
        expect(header).toContain('Path=/api/v1/auth/oauth');
        expect(header).toContain('Max-Age=600');
        expect(header).toContain('HttpOnly');
        expect(header).toContain('Secure');
        expect(header).toContain('SameSite=Lax');
      }
    });

    it('브라우저가 돌려보낸 Cookie 헤더를 읽으면 같은 값이 나와요', async () => {
      await fetch(`${baseUrl}/read`, {
        headers: { Cookie: '__Secure-gn_oauth_v=verifier-value; __Secure-gn_oauth_n=nonce-value' },
      });

      expect(received.at(-1)).toEqual({
        codeVerifier: 'verifier-value',
        transactionNonce: 'nonce-value',
      });
    });

    it('지울 때는 같은 경로·이름으로 값이 비고 이미 만료된 시각이 와요', async () => {
      const response = await fetch(`${baseUrl}/clear`);
      const setCookies = response.headers.getSetCookie();

      expect(setCookies).toHaveLength(2);
      for (const header of setCookies) {
        expect(header).toMatch(/^__Secure-gn_oauth_[vn]=;/);
        expect(header).toContain('Path=/api/v1/auth/oauth');
        expect(header).toContain('Secure');
        expect(header).toContain('Expires=Thu, 01 Jan 1970');
      }
    });
  });
});
