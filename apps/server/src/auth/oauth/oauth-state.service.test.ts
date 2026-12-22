import { createHash, createHmac, randomBytes } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../config/env.validation.js';
import { OAuthStateService } from './oauth-state.service.js';

// 첫 번째 randomBytes(code_verifier용)를 시험에서 정해진 값으로 바꿀 수 있게 감싸요. 나머지는 진짜 무작위예요.
vi.mock('node:crypto', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:crypto')>();
  return { ...actual, randomBytes: vi.fn(actual.randomBytes) };
});

// 시험용 가짜 값이에요(실제 키가 아니에요).
const SECRET = 's'.repeat(32);
const OTHER_SECRET = 'o'.repeat(32);

// 네이버 PKCE 가이드(3.5.8)의 검증 예시 값이에요.
const GUIDE_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const GUIDE_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

const NOW = new Date('2026-12-21T09:00:00.000Z');
const TEN_MINUTES = 10 * 60 * 1000;

const makeService = (secret = SECRET) =>
  new OAuthStateService({ get: () => secret } as unknown as ConfigService<Env, true>);

const sha256Base64Url = (value: string) => createHash('sha256').update(value).digest('base64url');

// state 안의 내용(앞부분)을 풀어서 봐요.
const decodePayload = (state: string) =>
  JSON.parse(Buffer.from(state.split('.')[0], 'base64url').toString('utf-8')) as Record<
    string,
    unknown
  >;

// 같은 비밀키로 서명한 state를 직접 만들어요(내용만 바꿔서 시험하려고요).
const signState = (payload: unknown, secret = SECRET) => {
  const encoded = Buffer.from(
    typeof payload === 'string' ? payload : JSON.stringify(payload),
  ).toString('base64url');
  const signature = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
};

describe('OAuthStateService', () => {
  let service: OAuthStateService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    service = makeService();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('createState', () => {
    it('state · code_verifier · code_challenge · nonce 네 값을 돌려줘요', () => {
      const result = service.createState({ provider: 'naver', returnTo: '/cats' });

      expect(Object.keys(result).sort()).toEqual(
        ['codeChallenge', 'codeVerifier', 'state', 'transactionNonce'].sort(),
      );
      expect(result.state.split('.')).toHaveLength(2);
    });

    it('code_verifier는 네이버 조건(43~128자, 허용 문자만)을 지켜요', () => {
      const { codeVerifier } = service.createState({ provider: 'naver' });

      expect(codeVerifier.length).toBeGreaterThanOrEqual(43);
      expect(codeVerifier.length).toBeLessThanOrEqual(128);
      expect(codeVerifier).toMatch(/^[A-Za-z0-9\-._~]+$/);
    });

    it('code_challenge는 code_verifier의 SHA-256(base64url, 패딩 없음)이에요', () => {
      const { codeVerifier, codeChallenge } = service.createState({ provider: 'naver' });

      expect(codeChallenge).toBe(sha256Base64Url(codeVerifier));
      expect(codeChallenge).not.toContain('=');
    });

    it('네이버 가이드의 예시 verifier에서 예시 challenge가 나와요', () => {
      vi.mocked(randomBytes).mockReturnValueOnce(Buffer.from(GUIDE_VERIFIER, 'base64url') as never);

      const result = service.createState({ provider: 'naver' });

      expect(result.codeVerifier).toBe(GUIDE_VERIFIER);
      expect(result.codeChallenge).toBe(GUIDE_CHALLENGE);
    });

    it('state 안에는 provider · returnTo · nonce · challenge · 발급 시각이 들어 있어요', () => {
      const result = service.createState({ provider: 'naver', returnTo: '/cats/1?tab=a' });

      expect(decodePayload(result.state)).toEqual({
        provider: 'naver',
        returnTo: '/cats/1?tab=a',
        transactionNonce: result.transactionNonce,
        codeChallenge: result.codeChallenge,
        issuedAt: NOW.getTime(),
      });
    });

    it('state에는 code_verifier가 들어가지 않아요(쿠키에만 있어요)', () => {
      const { state, codeVerifier } = service.createState({ provider: 'naver' });

      expect(state).not.toContain(codeVerifier);
      expect(JSON.stringify(decodePayload(state))).not.toContain(codeVerifier);
    });

    it('안전하지 않은 returnTo는 홈(/)으로 바꿔서 담아요', () => {
      const { state } = service.createState({ provider: 'naver', returnTo: 'https://evil.com' });

      expect(decodePayload(state).returnTo).toBe('/');
    });

    it('returnTo를 주지 않으면 홈(/)이에요', () => {
      const { state } = service.createState({ provider: 'naver' });

      expect(decodePayload(state).returnTo).toBe('/');
    });

    it('부를 때마다 값이 모두 새로 만들어져요', () => {
      const first = service.createState({ provider: 'naver' });
      const second = service.createState({ provider: 'naver' });

      expect(second.state).not.toBe(first.state);
      expect(second.codeVerifier).not.toBe(first.codeVerifier);
      expect(second.transactionNonce).not.toBe(first.transactionNonce);
    });
  });

  describe('verifyState', () => {
    // 로그인을 시작해서 돌아온 상황을 만들어요.
    const start = (returnTo?: unknown) => {
      const created = service.createState({ provider: 'naver', returnTo });
      return {
        created,
        args: {
          state: created.state,
          provider: 'naver' as const,
          transactionNonce: created.transactionNonce,
          codeVerifier: created.codeVerifier,
        },
      };
    };

    it('제대로 돌아오면 provider와 returnTo를 돌려줘요', () => {
      const { args } = start('/cats/1');

      expect(service.verifyState(args)).toEqual({ provider: 'naver', returnTo: '/cats/1' });
    });

    it.each(['state', 'provider', 'transactionNonce', 'codeVerifier'] as const)(
      '%s가 비어 있으면 null이에요',
      (name) => {
        const { args } = start();

        expect(service.verifyState({ ...args, [name]: undefined })).toBeNull();
        expect(service.verifyState({ ...args, [name]: '' })).toBeNull();
      },
    );

    it('다른 소셜(provider)로 돌아오면 null이에요', () => {
      const { args } = start();

      expect(service.verifyState({ ...args, provider: 'kakao' })).toBeNull();
    });

    it('쿠키의 nonce가 다르면 null이에요(다른 브라우저가 가져온 state)', () => {
      const { args } = start();

      expect(service.verifyState({ ...args, transactionNonce: 'another-nonce' })).toBeNull();
    });

    it('쿠키의 code_verifier가 다르면 null이에요(challenge와 짝이 안 맞아요)', () => {
      const { args } = start();

      expect(service.verifyState({ ...args, codeVerifier: GUIDE_VERIFIER })).toBeNull();
    });

    it('다른 로그인 시도의 쿠키 값을 섞어 쓰면 null이에요', () => {
      const first = start();
      const second = start();

      expect(
        service.verifyState({
          ...first.args,
          transactionNonce: second.created.transactionNonce,
          codeVerifier: second.created.codeVerifier,
        }),
      ).toBeNull();
    });

    describe('위조', () => {
      it('내용을 바꾸면 서명이 안 맞아서 null이에요', () => {
        const { created, args } = start('/cats');
        const [, signature] = created.state.split('.');
        const forged = Buffer.from(
          JSON.stringify({ ...decodePayload(created.state), returnTo: '/admin' }),
        ).toString('base64url');

        expect(service.verifyState({ ...args, state: `${forged}.${signature}` })).toBeNull();
      });

      it('서명을 바꾸면 null이에요', () => {
        const { created, args } = start();
        const [encoded] = created.state.split('.');

        expect(service.verifyState({ ...args, state: `${encoded}.AAAA` })).toBeNull();
      });

      it('다른 비밀키로 서명한 state는 null이에요', () => {
        const other = makeService(OTHER_SECRET);
        const created = other.createState({ provider: 'naver' });

        expect(
          service.verifyState({
            state: created.state,
            provider: 'naver',
            transactionNonce: created.transactionNonce,
            codeVerifier: created.codeVerifier,
          }),
        ).toBeNull();
      });

      it.each([
        ['점이 없어요', 'abcdef'],
        ['점이 세 개예요', 'a.b.c'],
        ['내용이 비었어요', '.signature'],
        ['서명이 비었어요', 'encoded.'],
        ['아무 문자열이에요', '!!!not-a-state!!!'],
      ])('모양이 다르면 null이에요: %s', (_name, state) => {
        const { args } = start();

        expect(service.verifyState({ ...args, state })).toBeNull();
      });

      it('서명은 맞아도 내용이 JSON이 아니면 null이에요(오류를 던지지 않아요)', () => {
        const { args } = start();

        expect(service.verifyState({ ...args, state: signState('this is not json') })).toBeNull();
      });

      it('서명은 맞아도 발급 시각이 숫자가 아니면 null이에요', () => {
        const { created, args } = start();
        const payload = { ...decodePayload(created.state), issuedAt: 'yesterday' };

        expect(service.verifyState({ ...args, state: signState(payload) })).toBeNull();
      });

      it('서명은 맞아도 필요한 값이 빠지면 null이에요(오류를 던지지 않아요)', () => {
        const { args } = start();

        expect(
          service.verifyState({ ...args, state: signState({ provider: 'naver' }) }),
        ).toBeNull();
      });
    });

    describe('유효 시간(10분)', () => {
      it('10분이 지나기 직전까지는 통과해요', () => {
        const { args } = start();

        vi.setSystemTime(NOW.getTime() + TEN_MINUTES);

        expect(service.verifyState(args)).not.toBeNull();
      });

      it('10분이 지나면 null이에요', () => {
        const { args } = start();

        vi.setSystemTime(NOW.getTime() + TEN_MINUTES + 1);

        expect(service.verifyState(args)).toBeNull();
      });

      it('미래 시각으로 발급된 state는 null이에요', () => {
        const { created, args } = start();
        const payload = { ...decodePayload(created.state), issuedAt: NOW.getTime() + 1000 };

        expect(service.verifyState({ ...args, state: signState(payload) })).toBeNull();
      });
    });

    it('state 안의 returnTo가 안전하지 않게 바뀐 채 서명돼 있어도 홈(/)으로 걸러요', () => {
      const { created, args } = start();
      const payload = { ...decodePayload(created.state), returnTo: '//evil.com' };

      expect(service.verifyState({ ...args, state: signState(payload) })).toEqual({
        provider: 'naver',
        returnTo: '/',
      });
    });
  });

  describe('normalizeReturnTo', () => {
    it.each([
      ['홈', '/', '/'],
      ['경로', '/cats', '/cats'],
      ['경로 + 쿼리 + 해시', '/cats/1?tab=a&b=c#top', '/cats/1?tab=a&b=c#top'],
      ['앞뒤 공백은 지워요', '  /cats  ', '/cats'],
      ['끝의 탭·줄바꿈도 trim으로 지워요', '/cats\t\n', '/cats'],
      [
        '인코딩된 문자는 그대로 둬요',
        '/search?q=%EA%B3%A0%EC%96%91%EC%9D%B4',
        '/search?q=%EA%B3%A0%EC%96%91%EC%9D%B4',
      ],
    ])('앱 내부 경로는 그대로 써요: %s', (_name, input, expected) => {
      expect(service.normalizeReturnTo(input)).toBe(expected);
    });

    it.each([
      ['undefined', undefined],
      ['null', null],
      ['숫자', 123],
      ['객체', { path: '/cats' }],
      ['배열', ['/cats']],
      ['빈 문자열', ''],
      ['공백뿐', '   '],
    ])('문자열이 아니거나 비어 있으면 홈(/)이에요: %s', (_name, input) => {
      expect(service.normalizeReturnTo(input)).toBe('/');
    });

    it.each([
      ['https 주소', 'https://evil.com'],
      ['http 주소', 'http://evil.com/path'],
      ['슬래시 두 개(//)', '//evil.com'],
      ['슬래시 두 개 + 경로', '//evil.com/cats'],
      ['앞에 공백이 있는 //', '  //evil.com'],
      ['역슬래시', '/\\evil.com'],
      ['경로 안의 역슬래시', '/cats\\..\\admin'],
      ['/로 시작하지 않는 경로', 'cats/1'],
      ['javascript 주소', 'javascript:alert(1)'],
      ['줄바꿈', '/cats\n/evil'],
      ['캐리지 리턴', '/cats\r/evil'],
      ['탭(경로 중간)', '/ca\tts'],
      ['제어문자(0x01)', '/cats\u0001'],
      ['DEL(0x7f)', '/cats\u007f'],
    ])('안전하지 않으면 홈(/)으로 바꿔요: %s', (_name, input) => {
      expect(service.normalizeReturnTo(input)).toBe('/');
    });
  });
});
