import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../config/env.validation.js';
import { NaverClient } from './naver.client.js';

// 시험용 가짜 값이에요(실제 키가 아니에요).
const CLIENT_ID = 'test-client-id';
const CLIENT_SECRET = 'test-client-secret';
const REDIRECT_URI = 'http://localhost:3000/api/v1/auth/oauth/naver/callback';

const ACCESS_TOKEN = 'test-naver-access-token';
const SOCIAL_ID = 'naver-user-id-12345';

// 01 §6.2 PKCE 예시 값(개발자센터 가이드 3.5.8)
const CODE_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CODE_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

const TOKEN_URL = 'https://nid.naver.com/oauth2.0/token';
const PROFILE_URL = 'https://openapi.naver.com/v1/nid/me';
const AUTHORIZE_URL = 'https://nid.naver.com/oauth2.0/authorize';

const LOGIN_FAILED_MESSAGE = '로그인에 실패했어요. 다시 시도해 주세요.';

const fakeConfig = {
  get: (key: string) =>
    ({
      NAVER_CLIENT_ID: CLIENT_ID,
      NAVER_CLIENT_SECRET: CLIENT_SECRET,
      NAVER_REDIRECT_URI: REDIRECT_URI,
    })[key],
} as unknown as ConfigService<Env, true>;

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const tokenOk = () => jsonResponse({ access_token: ACCESS_TOKEN, token_type: 'bearer' });
const profileOk = () =>
  jsonResponse({ resultcode: '00', message: 'success', response: { id: SOCIAL_ID } });

const loginArgs = { code: 'auth-code', state: 'signed-state', codeVerifier: CODE_VERIFIER };

describe('NaverClient', () => {
  let client: NaverClient;
  let fetchMock: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    client = new NaverClient(fakeConfig);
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
    it('네이버 로그인 주소에 필요한 값이 모두 붙어요', () => {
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

      // 날 값이 그대로 들어가면 안 되고, 읽어 보면 원래 값이어야 해요.
      expect(built).not.toContain(state);
      expect(new URL(built).searchParams.get('state')).toBe(state);
    });

    it('로그인 주소에 client_secret은 들어가지 않아요', () => {
      const built = client.buildAuthorizeUrl({ state: 's', codeChallenge: CODE_CHALLENGE });

      expect(built).not.toContain(CLIENT_SECRET);
      expect(built).not.toContain('code_verifier');
    });
  });

  describe('fetchSocialId', () => {
    it('code로 토큰을 받고 프로필의 고유 ID를 돌려줘요', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(profileOk());

      await expect(client.fetchSocialId(loginArgs)).resolves.toBe(SOCIAL_ID);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('토큰 요청은 POST이고 body에 필요한 값 6개가 정확히 담겨요', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(profileOk());

      await client.fetchSocialId(loginArgs);

      const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(TOKEN_URL);
      expect(options.method).toBe('POST');
      expect(options.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' });
      expect(Object.fromEntries(options.body as URLSearchParams)).toEqual({
        grant_type: 'authorization_code',
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code: 'auth-code',
        state: 'signed-state',
        code_verifier: CODE_VERIFIER,
      });
    });

    it('프로필 요청은 토큰을 Authorization 헤더(Bearer)에 담아 GET으로 보내요', async () => {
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

    it('프로필에 이름·이메일 등이 함께 와도 고유 ID 문자열만 돌려줘요', async () => {
      fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(
        jsonResponse({
          resultcode: '00',
          message: 'success',
          response: {
            id: SOCIAL_ID,
            email: 'someone@example.com',
            name: '홍길동',
            nickname: '별명',
            profile_image: 'https://example.com/p.png',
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

      it('토큰 요청이 4xx · 5xx로 응답할 때', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'invalid_request' }, 400));
        await expectLoginFailed(client.fetchSocialId(loginArgs));

        fetchMock.mockResolvedValueOnce(jsonResponse({}, 503));
        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('상태 코드가 오류면 본문이 정상 모양이어도 거절해요(본문만 믿지 않아요)', async () => {
        // 토큰 요청: 본문은 정상인데 상태만 500
        fetchMock.mockResolvedValueOnce(jsonResponse({ access_token: ACCESS_TOKEN }, 500));
        await expectLoginFailed(client.fetchSocialId(loginArgs));

        // 프로필 요청: 본문은 정상인데 상태만 500
        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockResolvedValueOnce(jsonResponse({ response: { id: SOCIAL_ID } }, 500));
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

      it('프로필 요청의 네트워크 오류', async () => {
        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockRejectedValueOnce(new TypeError('fetch failed'));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('프로필 요청이 4xx · 5xx로 응답할 때', async () => {
        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockResolvedValueOnce(jsonResponse({ resultcode: '024', message: 'x' }, 401));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it('프로필 응답이 JSON이 아닐 때', async () => {
        fetchMock
          .mockResolvedValueOnce(tokenOk())
          .mockResolvedValueOnce(new Response('oops', { status: 200 }));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });

      it.each([
        ['response가 없을 때', { resultcode: '00', message: 'success' }],
        ['response 안에 id가 없을 때', { resultcode: '00', response: {} }],
        ['id가 빈 문자열일 때', { resultcode: '00', response: { id: '' } }],
        ['id가 문자열이 아닐 때', { resultcode: '00', response: { id: 12345 } }],
      ])('프로필 응답 모양이 다르면 거절해요: %s', async (_name, body) => {
        fetchMock.mockResolvedValueOnce(tokenOk()).mockResolvedValueOnce(jsonResponse(body));

        await expectLoginFailed(client.fetchSocialId(loginArgs));
      });
    });

    it('토큰 요청이 실패하면 프로필 요청은 보내지 않아요', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({}, 400));

      await expectLoginFailed(client.fetchSocialId(loginArgs));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('오류 문구와 내용에 Secret·토큰·code_verifier가 나오지 않아요', async () => {
      fetchMock
        .mockResolvedValueOnce(tokenOk())
        .mockResolvedValueOnce(jsonResponse({ resultcode: '024' }, 401));

      const error = await expectLoginFailed(client.fetchSocialId(loginArgs));
      const shown = JSON.stringify({ message: error.message, response: error.getResponse() });

      expect(shown).not.toContain(CLIENT_SECRET);
      expect(shown).not.toContain(ACCESS_TOKEN);
      expect(shown).not.toContain(CODE_VERIFIER);
    });
  });
});
