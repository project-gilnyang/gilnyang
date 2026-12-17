import { describe, expect, it } from 'vitest';
import { envSchema } from './env.validation.js';

// 시험용 가짜 값이에요(실제 키가 아니에요).
const validEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://user:password@localhost:5432/db',
  JWT_USER_ACCESS_SECRET_KEY: 'a'.repeat(32),
  JWT_USER_REFRESH_SECRET_KEY: 'b'.repeat(32),
  JWT_ADMIN_ACCESS_SECRET_KEY: 'c'.repeat(32),
};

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
