// 👤 담당: A — KakaoClient(카카오 서버와 주고받는 일) 시험
// 진짜: KakaoClient · social-request.ts(요청 보내기) / 가짜: 네트워크(fetch)·설정(ConfigService)
// 카카오 개발자 문서 "카카오 로그인 REST API"의 파라미터 이름·모양을 그대로 확인해요.

import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../config/env.validation.js';
import { KakaoClient } from './kakao.client.js';

// 시험용 가짜 값이에요(실제 키가 아니에요).
const CLIENT_ID = 'test-kakao-rest-api-key';
const CLIENT_SECRET = 'test-kakao-client-secret';
const REDIRECT_URI = 'http://localhost:3000/api/v1/auth/oauth/kakao/callback';

const ACCESS_TOKEN = 'test-kakao-access-token';
const SOCIAL_ID_NUMBER = 3_912_345_678; // 카카오 회원번호(Long)는 JSON에서 숫자로 와요
const SOCIAL_ID = '3912345678';

const CODE_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CODE_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

const AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
const TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const PROFILE_URL = 'https://kapi.kakao.com/v2/user/me';

const LOGIN_FAILED_MESSAGE = '로그인에 실패했어요. 다시 시도해 주세요.';

const fakeConfig = {
  get: (key: string) =>
    ({
      KAKAO_CLIENT_ID: CLIENT_ID,
      KAKAO_CLIENT_SECRET: CLIENT_SECRET,
      KAKAO_REDIRECT_URI: REDIRECT_URI,
    })[key],
} as unknown as ConfigService<Env, true>;

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const tokenOk = () =>
  jsonResponse({
    token_type: 'bearer',
    access_token: ACCESS_TOKEN,
    expires_in: 43199,
    refresh_token: 'test-kakao-refresh-token',
    refresh_token_expires_in: 5184000,
  });
const profileOk = () => jsonResponse({ id: SOCIAL_ID_NUMBER });

const loginArgs = { code: 'auth-code', state: 'signed-state', codeVerifier: CODE_VERIFIER };

describe('KakaoClient', () => {
  let client: KakaoClient;
  let fetchMock: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    client = new KakaoClient(fakeConfig);
    fetchMock = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // 실패한 로그인은 원인과 상관없이 같은 오류(401 + 같은 문구)여야 해요.
  const expectLoginFailed = async (promise: Promise<unknown>) => {
    const error = await promise.catch((e: unknown) => e);

    expect(error).toBeInstanceOf(UnauthorizedException);
    expect((error as UnauthorizedException).getStatus()).toBe(401);
    expect((error as UnauthorizedException).message).toBe(LOGIN_FAILED_MESSAGE);
    return error as UnauthorizedException;
  };

  describe('buildAuthorizeUrl', () => {
    it('카카오 로그인 주소에 필요한 값이 모두 붙어요', () => {
      const url = new URL(
        client.buildAuthorizeUrl({ state: 'signed-state', codeChallenge: CODE_CHALLENGE }),
      );

      expect(`${url.origin}${url.pathname}`).toBe(AUTHORIZE_URL);
      expect(Object.fromEntries(url.searchParams)).toEqual({
        response_type: 'code',
        client_id: CLIENT_ID,
        redirect_uri: REDIRECT_URI,
        state: 'signed-state',
        code_challenge: CODE_CHALLENGE,
        code_challenge_method: 'S256',
      });
    });

    it('특수문자가 든 값도 주소가 깨지지 않게 인코딩돼요', () => {
      const state = 'a.b&c=d e/f?g';
      const built = client.buildAuthorizeUrl({ state, codeChallenge: CODE_CHALLENGE });

      expect(built).not.toContain(state);
      expect(new URL(built).searchParams.get('state')).toBe(state);
    });

    it('로그인 주소에 client_secret은 들어가지 않아요', () => {
      const built = client.buildAuthorizeUrl({ state: 's', codeChallenge: CODE_CHALLENGE });

      expect(built).not.toContain(CLIENT_SECRET);
      expect(built).not.toContain('client_secret');
    });

    it('닉네임·프로필 같은 추가 동의(scope)를 요청하지 않아요', () => {
      const url = new URL(client.buildAuthorizeUrl({ state: 's', codeChallenge: CODE_CHALLENGE }));

      expect(url.searchParams.has('scope')).toBe(false);
    });
  });

  describe('fetchSocialId', () => {
    it('code로 토큰을 받고 회원번호를 문자열로 돌려줘요', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(profileOk());

      await expect(client.fetchSocialId(loginArgs)).resolves.toBe(SOCIAL_ID);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('토큰 요청은 POST이고 body에 필요한 값 6개가 정확히 담겨요(redirect_uri 포함, state 제외)', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(profileOk());

      await client.fetchSocialId(loginArgs);

      const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(TOKEN_URL);
      expect(options.method).toBe('POST');
      expect(options.headers).toEqual({
        'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
      });
      expect(Object.fromEntries(options.body as URLSearchParams)).toEqual({
        grant_type: 'authorization_code',
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        code: 'auth-code',
        code_verifier: CODE_VERIFIER,
      });
    });

    it('state 없이 불러도 돼요(카카오 토큰 요청에 없는 값이라 받기만 해요)', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(profileOk());

      await expect(
        client.fetchSocialId({ code: 'auth-code', codeVerifier: CODE_VERIFIER }),
      ).resolves.toBe(SOCIAL_ID);
    });

    it('회원 정보 요청은 토큰을 Authorization 헤더(Bearer)에 담아 GET으로 보내요', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(profileOk());

      await client.fetchSocialId(loginArgs);

      const [url, options] = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(url).toBe(PROFILE_URL);
      expect(options.method).toBeUndefined(); // 지정하지 않으면 GET
      expect(options.headers).toEqual({ Authorization: `Bearer ${ACCESS_TOKEN}` });
      expect(options.body).toBeUndefined();
    });

    it('두 요청 모두 시간 제한(signal)이 걸려 있어요', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(profileOk());

      await client.fetchSocialId(loginArgs);

      for (const [, options] of fetchMock.mock.calls as [string, RequestInit][]) {
        expect(options.signal).toBeInstanceOf(AbortSignal);
      }
    });

    it('닉네임·이메일 등이 함께 와도 회원번호 문자열만 돌려줘요', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(
        jsonResponse({
          id: SOCIAL_ID_NUMBER,
          connected_at: '2026-12-22T00:00:00Z',
          kakao_account: {
            email: 'someone@example.com',
            profile: { nickname: '홍길동', profile_image_url: 'https://example.com/p.png' },
          },
        }),
      );

      const result = await client.fetchSocialId(loginArgs);

      expect(result).toBe(SOCIAL_ID);
      expect(typeof result).toBe('string');
    });

    describe('실패는 모두 같은 401 오류 하나로 통일돼요', () => {
      it('토큰 요청의 네트워크 오류', async () => {
        fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('토큰 요청이 시간 초과로 끊어졌을 때', async () => {
        fetchMock.mockRejectedValueOnce(new DOMException('timed out', 'TimeoutError'));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('토큰 요청이 4xx · 5xx로 응답할 때(인가 코드 만료·재사용 등)', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'invalid_grant' }, 400));
        await expectLoginFailed(client.fetchSocialId(loginArgs));

        fetchMock.mockResolvedValueOnce(jsonResponse({}, 503));
        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('상태 코드가 오류면 본문이 정상 모양이어도 거절해요(본문만 믿지 않아요)', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ access_token: ACCESS_TOKEN }, 500));
        await expectLoginFailed(client.fetchSocialId(loginArgs));

        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockResolvedValueOnce(jsonResponse({ id: SOCIAL_ID_NUMBER }, 500));
        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('토큰 응답이 JSON이 아닐 때', async () => {
        fetchMock.mockResolvedValueOnce(new Response('<html>not json</html>', { status: 200 }));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('200인데 본문이 오류(access_token 없음)일 때', async () => {
        fetchMock.mockResolvedValueOnce(
          jsonResponse({ error: 'invalid_request', error_description: 'bad code' }),
        );

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('access_token이 빈 문자열일 때', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ access_token: '' }));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('회원 정보 요청의 네트워크 오류', async () => {
        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockRejectedValueOnce(new TypeError('fetch failed'));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('회원 정보 요청이 4xx · 5xx로 응답할 때', async () => {
        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockResolvedValueOnce(jsonResponse({ msg: 'invalid token', code: -401 }, 401));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('회원 정보 응답이 JSON이 아닐 때', async () => {
        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockResolvedValueOnce(new Response('oops', { status: 200 }));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it.each([
        ['id가 없을 때', {}],
        ['id가 숫자가 아니라 문자열일 때', { id: '3912345678' }],
        ['id가 0일 때', { id: 0 }],
        ['id가 음수일 때', { id: -1 }],
        ['id가 소수일 때', { id: 1.5 }],
        // 2^53 이상 숫자는 자바스크립트가 뒷자리를 바꿔 읽어서 다른 사람과 섞일 수 있어요
        ['id가 안전한 정수 범위를 넘을 때', { id: 2 ** 53 + 2 }],
        ['id가 null일 때', { id: null }],
      ])('회원 정보 응답 모양이 다르면 거절해요: %s', async (_name, body) => {
        fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(jsonResponse(body));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });
    });

    it('토큰 요청이 실패하면 회원 정보 요청은 보내지 않아요', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({}, 400));

      await expectLoginFailed(client.fetchSocialId(loginArgs));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('오류 문구와 내용에 Secret·토큰·code_verifier가 나오지 않아요', async () => {
      fetchMock
        .mockResolvedValueOnce(tokenOk())
        .mockResolvedValueOnce(jsonResponse({ msg: 'invalid token', code: -401 }, 401));

      const error = await expectLoginFailed(client.fetchSocialId(loginArgs));
      const shown = JSON.stringify({ message: error.message, response: error.getResponse() });

      expect(shown).not.toContain(CLIENT_SECRET);
      expect(shown).not.toContain(ACCESS_TOKEN);
      expect(shown).not.toContain(CODE_VERIFIER);
    });
  });
});
