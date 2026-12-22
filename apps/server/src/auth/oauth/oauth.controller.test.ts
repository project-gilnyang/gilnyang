// 👤 담당: A — GET /auth/oauth/:provider/login · /callback 을 "실제 서버처럼" 연결해서 시험
// 진짜: Nest 라우팅(/api/v1 앞부분) · cookie-parser · 전역 검증 파이프 · 오류 필터(main.ts와 같은 설정) ·
//       OAuthController · OAuthService · OAuthStateService · CookieService
// 가짜: 네이버·카카오 호출(NaverClient · KakaoClient), 로그인 서비스(OAuthLoginService, DB가 필요해서)
// 확인하는 것: 302 이동 주소(Location) · 쿠키 헤더(Set-Cookie) · 네이버가 붙이는 추가 쿼리가 400으로 막히지 않는지

import 'reflect-metadata';

import { Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllExceptionsFilter } from '../../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { CookieService } from '../cookie.service.js';
import { KakaoClient } from './kakao.client.js';
import { NaverClient } from './naver.client.js';
import { OAuthController } from './oauth.controller.js';
import { OAuthLoginService } from './oauth-login.service.js';
import { OAuthStateService } from './oauth-state.service.js';
import { OAuthService } from './oauth.service.js';

const naverClient = {
  buildAuthorizeUrl: vi.fn(
    ({ state, codeChallenge }: { state: string; codeChallenge: string }) =>
      `https://nid.naver.example/authorize?state=${encodeURIComponent(state)}&code_challenge=${codeChallenge}`,
  ),
  fetchSocialId: vi.fn(async (_input: unknown) => 'naver-social-1'),
};
const kakaoClient = {
  buildAuthorizeUrl: vi.fn(
    ({ state, codeChallenge }: { state: string; codeChallenge: string }) =>
      `https://kauth.kakao.example/authorize?state=${encodeURIComponent(state)}&code_challenge=${codeChallenge}`,
  ),
  fetchSocialId: vi.fn(async (_input: unknown) => '1234567890'),
};
const loginService = { login: vi.fn(async (_input: unknown): Promise<string> => '/') };

@Module({
  imports: [
    // 시험용 가짜 설정이에요(실제 키가 아니에요). 쿠키 접두사를 운영과 같게 켜요.
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      load: [
        () => ({
          OAUTH_STATE_SECRET: 's'.repeat(40),
          AUTH_COOKIE_PREFIX_ENABLED: true,
          JWT_USER_ACCESS_TTL_SECONDS: 1800,
          JWT_USER_REFRESH_TTL_SECONDS: 1209600,
          JWT_ADMIN_ACCESS_TTL_SECONDS: 28800,
        }),
      ],
    }),
  ],
  controllers: [OAuthController],
  providers: [
    OAuthService,
    OAuthStateService,
    CookieService,
    { provide: NaverClient, useValue: naverClient },
    { provide: KakaoClient, useValue: kakaoClient },
    { provide: OAuthLoginService, useValue: loginService },
  ],
})
class OAuthTestModule {}

@Module({
  imports: [
    OAuthTestModule,
    RouterModule.register([{ path: 'api/v1', children: [OAuthTestModule] }]),
  ],
})
class TestRootModule {}

describe('GET /api/v1/auth/oauth/:provider/login · /callback', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    app = await NestFactory.create(TestRootModule, { logger: false });
    app.use(cookieParser());
    app.useGlobalPipes(createValidationPipe());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    naverClient.fetchSocialId.mockClear();
    kakaoClient.fetchSocialId.mockClear();
    loginService.login.mockClear();
    loginService.login.mockResolvedValue('/');
  });

  // 브라우저처럼 이동(redirect)을 따라가지 않고, 302 응답 자체를 봐요
  const get = (path: string, cookie?: string) =>
    fetch(`${baseUrl}${path}`, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} });

  // Set-Cookie 헤더 → "이름=값" 줄들
  const toCookieHeader = (response: Response) =>
    response.headers
      .getSetCookie()
      .map((header) => header.split(';')[0])
      .join('; ');

  // 로그인 시작을 실행해서 { 쿠키 헤더, state } 를 받아요
  async function startLogin(query = '') {
    const response = await get(`/api/v1/auth/oauth/naver/login${query}`);
    const location = new URL(response.headers.get('location')!);
    return {
      response,
      cookieHeader: toCookieHeader(response),
      state: location.searchParams.get('state')!,
    };
  }

  describe('login (시작)', () => {
    it('302로 네이버 로그인 주소에 이동시켜요 (state·code_challenge 포함)', async () => {
      const { response } = await startLogin();
      const location = new URL(response.headers.get('location')!);

      expect(response.status).toBe(302);
      expect(location.origin + location.pathname).toBe('https://nid.naver.example/authorize');
      expect(location.searchParams.get('state')).toMatch(/^[\w-]+\.[\w-]+$/);
      expect(location.searchParams.get('code_challenge')).toMatch(/^[\w-]{43}$/);
    });

    it('임시 쿠키 2개를 HttpOnly · Secure · Lax · 경로 /api/v1/auth/oauth · 10분으로 심어요', async () => {
      const { response } = await startLogin();
      const setCookies = response.headers.getSetCookie();

      expect(setCookies).toHaveLength(2);
      expect(setCookies.map((h) => h.split('=')[0]).sort()).toEqual([
        '__Secure-gn_oauth_n',
        '__Secure-gn_oauth_v',
      ]);
      for (const header of setCookies) {
        expect(header).toContain('Path=/api/v1/auth/oauth');
        expect(header).toContain('Max-Age=600');
        expect(header).toContain('HttpOnly');
        expect(header).toContain('Secure');
        expect(header).toContain('SameSite=Lax');
      }
    });

    it('?returnTo= 쿼리를 받아도 전역 검증 파이프가 400으로 막지 않아요', async () => {
      const { response } = await startLogin('?returnTo=/cats/new');

      expect(response.status).toBe(302);
    });

    it('모르는 쿼리가 붙어도 400이 아니에요', async () => {
      const { response } = await startLogin('?returnTo=/&utm_source=ad&foo=bar');

      expect(response.status).toBe(302);
    });

    it('로그인 쿠키(gn_at·gn_rt)는 심지 않아요', async () => {
      const { response } = await startLogin();

      expect(response.headers.getSetCookie().some((h) => /gn_at|gn_rt/.test(h))).toBe(false);
    });

    it('kakao: 302로 카카오 로그인 주소에 이동시키고 임시 쿠키 2개를 심어요', async () => {
      const response = await get('/api/v1/auth/oauth/kakao/login?returnTo=/cats/new');
      const location = new URL(response.headers.get('location')!);

      expect(response.status).toBe(302);
      expect(location.origin + location.pathname).toBe('https://kauth.kakao.example/authorize');
      expect(location.searchParams.get('state')).toMatch(/^[\w-]+\.[\w-]+$/);
      expect(response.headers.getSetCookie()).toHaveLength(2);
    });

    it('naver·kakao가 아닌 provider는 JSON 404 { code, message }예요', async () => {
      const response = await get('/api/v1/auth/oauth/google/login');

      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({ code: 'NOT_FOUND' });
      expect(response.headers.getSetCookie()).toHaveLength(0);
    });
  });

  describe('callback (네이버에서 돌아옴)', () => {
    it('성공: 로그인 서비스가 정한 주소로 302 이동하고 임시 쿠키를 지워요', async () => {
      const { cookieHeader, state } = await startLogin('?returnTo=/cats/new');
      loginService.login.mockResolvedValue('/cats/new');

      const response = await get(
        `/api/v1/auth/oauth/naver/callback?code=abc&state=${encodeURIComponent(state)}`,
        cookieHeader,
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/cats/new');
      expect(loginService.login).toHaveBeenCalledWith(
        expect.objectContaining({
          provider: 'naver',
          socialId: 'naver-social-1',
          returnTo: '/cats/new',
        }),
      );
      const cleared = response.headers.getSetCookie();
      expect(cleared).toHaveLength(2);
      for (const header of cleared) {
        expect(header).toMatch(/^__Secure-gn_oauth_[vn]=;/);
        expect(header).toContain('Expires=Thu, 01 Jan 1970');
      }
    });

    it('네이버가 붙이는 error_description 같은 추가 쿼리가 있어도 400이 아니에요', async () => {
      const { cookieHeader, state } = await startLogin();

      const response = await get(
        `/api/v1/auth/oauth/naver/callback?code=abc&state=${encodeURIComponent(state)}&error_description=x&extra=1`,
        cookieHeader,
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/');
    });

    it('사용자가 취소(?error=access_denied)하면 /login 으로 이동해요', async () => {
      const { cookieHeader, state } = await startLogin();

      const response = await get(
        `/api/v1/auth/oauth/naver/callback?error=access_denied&error_description=canceled&state=${encodeURIComponent(state)}`,
        cookieHeader,
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/login');
      expect(naverClient.fetchSocialId).not.toHaveBeenCalled();
    });

    it('쿠키 없이 오면 JSON 오류가 아니라 /login?error=LOGIN_FAILED 로 이동해요', async () => {
      const { state } = await startLogin();

      const response = await get(
        `/api/v1/auth/oauth/naver/callback?code=abc&state=${encodeURIComponent(state)}`,
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/login?error=LOGIN_FAILED');
      expect(loginService.login).not.toHaveBeenCalled();
    });

    it('code·state가 아예 없어도 500이 아니라 /login?error=LOGIN_FAILED 예요', async () => {
      const response = await get('/api/v1/auth/oauth/naver/callback');

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/login?error=LOGIN_FAILED');
    });

    it('?code=a&code=b 처럼 배열로 와도 500이 아니에요', async () => {
      const { cookieHeader, state } = await startLogin();

      const response = await get(
        `/api/v1/auth/oauth/naver/callback?code=a&code=b&state=${encodeURIComponent(state)}`,
        cookieHeader,
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/login?error=LOGIN_FAILED');
    });

    it('로그인 서비스가 DB 오류로 실패해도 500 JSON이 아니라 /login?error=LOGIN_FAILED 예요', async () => {
      const { cookieHeader, state } = await startLogin();
      loginService.login.mockRejectedValue(new Error('db down'));

      const response = await get(
        `/api/v1/auth/oauth/naver/callback?code=abc&state=${encodeURIComponent(state)}`,
        cookieHeader,
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/login?error=LOGIN_FAILED');
    });

    it('한 번 쓴 쿠키·state는 다시 쓸 수 없어요 (쿠키가 지워지므로)', async () => {
      const { cookieHeader, state } = await startLogin();
      const path = `/api/v1/auth/oauth/naver/callback?code=abc&state=${encodeURIComponent(state)}`;

      const first = await get(path, cookieHeader);
      // 브라우저는 지워진 쿠키를 다시 보내지 않아요(쿠키 헤더 없이 같은 요청)
      const second = await get(path);

      expect(first.headers.get('location')).toBe('/');
      expect(second.headers.get('location')).toBe('/login?error=LOGIN_FAILED');
    });

    it('kakao: 카카오에서 돌아와 성공하면 로그인 서비스에 provider kakao로 넘기고 302 이동해요', async () => {
      const start = await get('/api/v1/auth/oauth/kakao/login?returnTo=/cats/new');
      const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
      loginService.login.mockResolvedValue('/cats/new');

      const response = await get(
        `/api/v1/auth/oauth/kakao/callback?code=abc&state=${encodeURIComponent(state)}`,
        toCookieHeader(start),
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/cats/new');
      expect(loginService.login).toHaveBeenCalledWith(
        expect.objectContaining({ provider: 'kakao', socialId: '1234567890' }),
      );
      expect(naverClient.fetchSocialId).not.toHaveBeenCalled();
    });

    it('naver·kakao가 아닌 provider는 JSON 404예요', async () => {
      const response = await get('/api/v1/auth/oauth/google/callback?code=a&state=b');

      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({ code: 'NOT_FOUND' });
    });
  });
});
