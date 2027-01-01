import { describe, expect, it } from 'vitest';
import { envSchema } from './env.validation.js';

// 시험용 가짜 값이에요(실제 키가 아니에요).
const validEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://user:password@localhost:5432/db',
  JWT_USER_ACCESS_SECRET_KEY: 'a'.repeat(32),
  JWT_USER_REFRESH_SECRET_KEY: 'b'.repeat(32),
  JWT_ADMIN_ACCESS_SECRET_KEY: 'c'.repeat(32),
  KAKAO_CLIENT_ID: 'kakao-test-client-id',
  KAKAO_CLIENT_SECRET: 'kakao-test-client-secret',
  KAKAO_REDIRECT_URI: 'http://localhost:3000/api/v1/auth/oauth/kakao/callback',
  NAVER_CLIENT_ID: 'naver-test-client-id',
  NAVER_CLIENT_SECRET: 'naver-test-client-secret',
  NAVER_REDIRECT_URI: 'http://localhost:3000/api/v1/auth/oauth/naver/callback',
  OAUTH_STATE_SECRET: 'd'.repeat(32),
  WITHDRAWAL_HASH_SALT: 'w'.repeat(32),
  VAPID_PUBLIC_KEY: 'test-vapid-public-key',
  VAPID_PRIVATE_KEY: 'test-vapid-private-key',
  VAPID_SUBJECT: 'mailto:test@example.com',
};

// validEnv에서 이름 하나만 뺀 값이에요.
const withoutKey = (name: string) =>
  Object.fromEntries(Object.entries(validEnv).filter(([key]) => key !== name));

describe('envSchema 인증 설정', () => {
  it('유효 기간과 접두사를 정하지 않으면 정책 01 §6.3 기본값을 써요', () => {
    const result = envSchema.parse(validEnv);

    expect(result.JWT_USER_ACCESS_TTL_SECONDS).toBe(30 * 60);
    expect(result.JWT_USER_REFRESH_TTL_SECONDS).toBe(14 * 24 * 60 * 60);
    expect(result.JWT_USER_REFRESH_MAX_LIFETIME_SECONDS).toBe(90 * 24 * 60 * 60);
    expect(result.JWT_ADMIN_ACCESS_TTL_SECONDS).toBe(8 * 60 * 60);
    expect(result.AUTH_COOKIE_PREFIX_ENABLED).toBe(true);
  });

  it('환경변수 문자열을 숫자로 바꿔 유효 기간을 덮어써요', () => {
    const result = envSchema.parse({ ...validEnv, JWT_USER_ACCESS_TTL_SECONDS: '60' });

    expect(result.JWT_USER_ACCESS_TTL_SECONDS).toBe(60);
  });

  it('유효 기간이 0 이하이거나 숫자가 아니면 거절해요', () => {
    expect(envSchema.safeParse({ ...validEnv, JWT_USER_ACCESS_TTL_SECONDS: '0' }).success).toBe(
      false,
    );
    expect(envSchema.safeParse({ ...validEnv, JWT_ADMIN_ACCESS_TTL_SECONDS: 'abc' }).success).toBe(
      false,
    );
  });

  it("AUTH_COOKIE_PREFIX_ENABLED가 'false'이면 꺼져요('false'가 true로 읽히면 안 돼요)", () => {
    const result = envSchema.parse({ ...validEnv, AUTH_COOKIE_PREFIX_ENABLED: 'false' });

    expect(result.AUTH_COOKIE_PREFIX_ENABLED).toBe(false);
  });

  it("SIGNUP_ENABLED는 'true'·'false'를 불리언으로 바꾸고, 없거나 비면 undefined예요", () => {
    expect(envSchema.parse({ ...validEnv, SIGNUP_ENABLED: 'true' }).SIGNUP_ENABLED).toBe(true);
    expect(envSchema.parse({ ...validEnv, SIGNUP_ENABLED: 'false' }).SIGNUP_ENABLED).toBe(false);
    expect(envSchema.parse(validEnv).SIGNUP_ENABLED).toBeUndefined();
    expect(envSchema.parse({ ...validEnv, SIGNUP_ENABLED: '' }).SIGNUP_ENABLED).toBeUndefined();
    expect(envSchema.safeParse({ ...validEnv, SIGNUP_ENABLED: 'yes' }).success).toBe(false);
  });

  it("AUTH_COOKIE_PREFIX_ENABLED는 'true'·'false'만 받아요", () => {
    expect(envSchema.safeParse({ ...validEnv, AUTH_COOKIE_PREFIX_ENABLED: 'yes' }).success).toBe(
      false,
    );
  });

  it('서명 키가 없거나 32자보다 짧으면 거절해요', () => {
    const withoutAdminKey = Object.fromEntries(
      Object.entries(validEnv).filter(([name]) => name !== 'JWT_ADMIN_ACCESS_SECRET_KEY'),
    );

    expect(envSchema.safeParse(withoutAdminKey).success).toBe(false);
    expect(envSchema.safeParse({ ...validEnv, JWT_USER_ACCESS_SECRET_KEY: 'short' }).success).toBe(
      false,
    );
  });

  it.each([
    ['사용자 access와 refresh', { JWT_USER_REFRESH_SECRET_KEY: 'a'.repeat(32) }],
    ['사용자 access와 어드민', { JWT_ADMIN_ACCESS_SECRET_KEY: 'a'.repeat(32) }],
    ['사용자 refresh와 어드민', { JWT_ADMIN_ACCESS_SECRET_KEY: 'b'.repeat(32) }],
  ])('서명 키 %s가 같으면 거절해요', (_name, override) => {
    const result = envSchema.safeParse({ ...validEnv, ...override });

    expect(result.success).toBe(false);
  });

  it('서명 키가 같을 때 오류 문구에 키 값은 나오지 않아요', () => {
    const result = envSchema.safeParse({
      ...validEnv,
      JWT_USER_REFRESH_SECRET_KEY: validEnv.JWT_USER_ACCESS_SECRET_KEY,
    });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).not.toContain(validEnv.JWT_USER_ACCESS_SECRET_KEY);
  });
});

describe('envSchema 네이버 소셜 로그인 설정', () => {
  it('네이버 값과 OAUTH_STATE_SECRET이 있으면 통과해요', () => {
    const result = envSchema.parse(validEnv);

    expect(result.KAKAO_CLIENT_ID).toBe(validEnv.KAKAO_CLIENT_ID);
    expect(result.KAKAO_REDIRECT_URI).toBe(validEnv.KAKAO_REDIRECT_URI);
    expect(result.NAVER_CLIENT_ID).toBe(validEnv.NAVER_CLIENT_ID);
    expect(result.NAVER_REDIRECT_URI).toBe(validEnv.NAVER_REDIRECT_URI);
    expect(result.OAUTH_STATE_SECRET).toBe(validEnv.OAUTH_STATE_SECRET);
  });

  it.each([
    'KAKAO_CLIENT_ID',
    'KAKAO_CLIENT_SECRET',
    'KAKAO_REDIRECT_URI',
    'NAVER_CLIENT_ID',
    'NAVER_CLIENT_SECRET',
    'NAVER_REDIRECT_URI',
    'OAUTH_STATE_SECRET',
  ])('%s가 없으면 거절해요', (name) => {
    expect(envSchema.safeParse(withoutKey(name)).success).toBe(false);
  });

  it('NAVER_CLIENT_ID·NAVER_CLIENT_SECRET이 비어 있거나 공백뿐이면 거절해요', () => {
    expect(envSchema.safeParse({ ...validEnv, NAVER_CLIENT_ID: '' }).success).toBe(false);
    expect(envSchema.safeParse({ ...validEnv, NAVER_CLIENT_SECRET: '   ' }).success).toBe(false);
  });

  it('KAKAO_CLIENT_ID·KAKAO_CLIENT_SECRET이 비어 있거나 공백뿐이면 거절해요', () => {
    expect(envSchema.safeParse({ ...validEnv, KAKAO_CLIENT_ID: '' }).success).toBe(false);
    expect(envSchema.safeParse({ ...validEnv, KAKAO_CLIENT_SECRET: '   ' }).success).toBe(false);
  });

  it('KAKAO_REDIRECT_URI가 주소 형식이 아니면 거절해요', () => {
    expect(
      envSchema.safeParse({ ...validEnv, KAKAO_REDIRECT_URI: '/api/v1/auth/oauth/kakao/callback' })
        .success,
    ).toBe(false);
  });

  it('NAVER_REDIRECT_URI가 주소 형식이 아니면 거절해요', () => {
    expect(
      envSchema.safeParse({ ...validEnv, NAVER_REDIRECT_URI: '/api/v1/auth/oauth/naver/callback' })
        .success,
    ).toBe(false);
  });

  it('OAUTH_STATE_SECRET이 32자보다 짧으면 거절해요', () => {
    expect(envSchema.safeParse({ ...validEnv, OAUTH_STATE_SECRET: 'short' }).success).toBe(false);
  });

  it.each([
    ['사용자 access', 'JWT_USER_ACCESS_SECRET_KEY'],
    ['사용자 refresh', 'JWT_USER_REFRESH_SECRET_KEY'],
    ['어드민', 'JWT_ADMIN_ACCESS_SECRET_KEY'],
  ])('OAUTH_STATE_SECRET이 %s 서명 키와 같으면 거절해요', (_name, jwtKey) => {
    const sameAsJwtKey = validEnv[jwtKey as keyof typeof validEnv];

    expect(envSchema.safeParse({ ...validEnv, OAUTH_STATE_SECRET: sameAsJwtKey }).success).toBe(
      false,
    );
  });

  it('OAUTH_STATE_SECRET이 같을 때 오류 문구에 값은 나오지 않아요', () => {
    const result = envSchema.safeParse({
      ...validEnv,
      OAUTH_STATE_SECRET: validEnv.JWT_USER_ACCESS_SECRET_KEY,
    });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).not.toContain(validEnv.JWT_USER_ACCESS_SECRET_KEY);
  });
});

describe('envSchema 재가입 차단 해시 salt', () => {
  it('WITHDRAWAL_HASH_SALT가 있으면 문자열 그대로 읽어요(숫자로 바꾸지 않아요)', () => {
    const result = envSchema.parse({ ...validEnv, WITHDRAWAL_HASH_SALT: '1234567890123456' });

    expect(result.WITHDRAWAL_HASH_SALT).toBe('1234567890123456');
  });

  it('WITHDRAWAL_HASH_SALT가 없으면 거절해요', () => {
    expect(envSchema.safeParse(withoutKey('WITHDRAWAL_HASH_SALT')).success).toBe(false);
  });

  it('WITHDRAWAL_HASH_SALT가 16자보다 짧으면 거절하고 16자면 통과해요', () => {
    expect(envSchema.safeParse({ ...validEnv, WITHDRAWAL_HASH_SALT: 'w'.repeat(15) }).success).toBe(
      false,
    );
    expect(envSchema.safeParse({ ...validEnv, WITHDRAWAL_HASH_SALT: 'w'.repeat(16) }).success).toBe(
      true,
    );
  });

  it('WITHDRAWAL_HASH_SALT가 비어 있으면 거절해요', () => {
    expect(envSchema.safeParse({ ...validEnv, WITHDRAWAL_HASH_SALT: '' }).success).toBe(false);
  });
});

describe('envSchema 웹 푸시 VAPID 설정', () => {
  it('VAPID 값 3개가 있으면 그대로 읽어요', () => {
    const result = envSchema.parse(validEnv);

    expect(result.VAPID_PUBLIC_KEY).toBe(validEnv.VAPID_PUBLIC_KEY);
    expect(result.VAPID_PRIVATE_KEY).toBe(validEnv.VAPID_PRIVATE_KEY);
    expect(result.VAPID_SUBJECT).toBe(validEnv.VAPID_SUBJECT);
  });

  it.each(['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'])(
    '%s가 없으면 거절해요',
    (name) => {
      expect(envSchema.safeParse(withoutKey(name)).success).toBe(false);
    },
  );

  it('VAPID 공개키·비밀키가 비어 있거나 공백뿐이면 거절해요', () => {
    expect(envSchema.safeParse({ ...validEnv, VAPID_PUBLIC_KEY: '' }).success).toBe(false);
    expect(envSchema.safeParse({ ...validEnv, VAPID_PRIVATE_KEY: '   ' }).success).toBe(false);
  });

  it('VAPID_SUBJECT는 mailto: 또는 https://로 시작해야 해요', () => {
    expect(
      envSchema.safeParse({ ...validEnv, VAPID_SUBJECT: 'https://gilnyang.com' }).success,
    ).toBe(true);
    expect(envSchema.safeParse({ ...validEnv, VAPID_SUBJECT: 'test@example.com' }).success).toBe(
      false,
    );
    expect(envSchema.safeParse({ ...validEnv, VAPID_SUBJECT: 'http://gilnyang.com' }).success).toBe(
      false,
    );
  });
});

describe('envSchema 어드민 접속기록 로그 그룹(D21)', () => {
  const GROUP = '/gilnyang/prod/admin-access';

  it('개발·테스트에서는 없어도 통과하고, 값은 undefined예요', () => {
    for (const nodeEnv of ['development', 'test']) {
      const result = envSchema.safeParse({ ...validEnv, NODE_ENV: nodeEnv });
      expect(result.success).toBe(true);
      expect(result.data?.ADMIN_ACCESS_LOG_GROUP).toBeUndefined();
    }
  });

  it('값이 있으면 앞뒤 공백을 지우고 그대로 읽어요', () => {
    const result = envSchema.parse({ ...validEnv, ADMIN_ACCESS_LOG_GROUP: `  ${GROUP}  ` });

    expect(result.ADMIN_ACCESS_LOG_GROUP).toBe(GROUP);
  });

  it('.env.example처럼 값을 비워 둔 줄은 없음으로 보고 개발에서는 통과해요', () => {
    const result = envSchema.safeParse({ ...validEnv, ADMIN_ACCESS_LOG_GROUP: '' });

    expect(result.success).toBe(true);
    expect(result.data?.ADMIN_ACCESS_LOG_GROUP).toBeUndefined();
  });

  it('운영(production)에서 값이 있으면 통과해요', () => {
    const result = envSchema.safeParse({
      ...validEnv,
      NODE_ENV: 'production',
      ADMIN_ACCESS_LOG_GROUP: GROUP,
    });

    expect(result.success).toBe(true);
  });

  it('운영(production)에서 값이 없으면 거절하고, 오류는 이 변수 이름을 가리켜요', () => {
    const result = envSchema.safeParse({ ...validEnv, NODE_ENV: 'production' });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toContain(
      'ADMIN_ACCESS_LOG_GROUP',
    );
  });

  it('운영(production)에서 비어 있거나 공백뿐이어도 거절해요', () => {
    for (const value of ['', '   ']) {
      const result = envSchema.safeParse({
        ...validEnv,
        NODE_ENV: 'production',
        ADMIN_ACCESS_LOG_GROUP: value,
      });
      expect(result.success).toBe(false);
    }
  });

  it('거절 메시지에 값이 들어가지 않아요', () => {
    const result = envSchema.safeParse({ ...validEnv, NODE_ENV: 'production' });

    expect(JSON.stringify(result.error?.issues)).not.toContain(validEnv.DATABASE_URL);
  });
});
