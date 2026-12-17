import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.validation.js';
import { TokenService } from './token.service.js';

// 시험용 가짜 값이에요(실제 키가 아니에요).
const USER_ACCESS_SECRET = 'a'.repeat(32);
const USER_REFRESH_SECRET = 'b'.repeat(32);
const ADMIN_ACCESS_SECRET = 'c'.repeat(32);

const USER_ACCESS_TTL = 30 * 60;
const USER_REFRESH_TTL = 14 * 24 * 60 * 60;
const ADMIN_ACCESS_TTL = 8 * 60 * 60;
const MAX_LIFETIME = 90 * 24 * 60 * 60;
const DAY = 24 * 60 * 60;

const START = new Date('2026-12-17T00:00:00.000Z');
const startSeconds = Math.floor(START.getTime() / 1000);

describe('TokenService', () => {
  let service: TokenService;
  let jwt: JwtService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);

    jwt = new JwtService();
    const config = new ConfigService<Env, true>({
      JWT_USER_ACCESS_SECRET_KEY: USER_ACCESS_SECRET,
      JWT_USER_REFRESH_SECRET_KEY: USER_REFRESH_SECRET,
      JWT_ADMIN_ACCESS_SECRET_KEY: ADMIN_ACCESS_SECRET,
      JWT_USER_ACCESS_TTL_SECONDS: USER_ACCESS_TTL,
      JWT_USER_REFRESH_TTL_SECONDS: USER_REFRESH_TTL,
      JWT_USER_REFRESH_MAX_LIFETIME_SECONDS: MAX_LIFETIME,
      JWT_ADMIN_ACCESS_TTL_SECONDS: ADMIN_ACCESS_TTL,
    });
    service = new TokenService(jwt, config);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('발급과 검증', () => {
    it('사용자 access 토큰: 발급한 id가 그대로 나오고 role·status는 들어 있지 않아요', () => {
      const payload = service.verifyUserAccessToken(service.generateUserAccessToken(5));

      expect(payload).toEqual({
        userId: 5,
        iat: startSeconds,
        exp: startSeconds + USER_ACCESS_TTL,
      });
      expect(payload).not.toHaveProperty('role');
      expect(payload).not.toHaveProperty('status');
    });

    it('사용자 refresh 토큰: 처음 로그인 시각(fia)을 생략하면 지금이에요', () => {
      const payload = service.verifyUserRefreshToken(service.generateUserRefreshToken(5));

      expect(payload).toEqual({
        userId: 5,
        fia: startSeconds,
        iat: startSeconds,
        exp: startSeconds + USER_REFRESH_TTL,
      });
    });

    it('어드민 access 토큰: adminId가 나와요', () => {
      const payload = service.verifyAdminAccessToken(service.generateAdminAccessToken(2));

      expect(payload).toEqual({
        adminId: 2,
        iat: startSeconds,
        exp: startSeconds + ADMIN_ACCESS_TTL,
      });
    });
  });

  describe('거절하면 null (예외를 던지지 않아요)', () => {
    it('다른 종류의 키로 만든 토큰은 거절해요', () => {
      const userAccess = service.generateUserAccessToken(1);
      const userRefresh = service.generateUserRefreshToken(1);
      const adminAccess = service.generateAdminAccessToken(1);

      expect(service.verifyUserRefreshToken(userAccess)).toBeNull();
      expect(service.verifyAdminAccessToken(userAccess)).toBeNull();
      expect(service.verifyUserAccessToken(userRefresh)).toBeNull();
      expect(service.verifyAdminAccessToken(userRefresh)).toBeNull();
      expect(service.verifyUserAccessToken(adminAccess)).toBeNull();
      expect(service.verifyUserRefreshToken(adminAccess)).toBeNull();
    });

    it('엉터리 문자열이나 위조된 토큰은 거절해요', () => {
      const token = service.generateUserAccessToken(1);
      const [header, , signature] = token.split('.');
      const tampered = `${header}.${Buffer.from('{"userId":999}').toString('base64url')}.${signature}`;

      expect(service.verifyUserAccessToken('not-a-token')).toBeNull();
      expect(service.verifyUserAccessToken('')).toBeNull();
      expect(service.verifyUserAccessToken(tampered)).toBeNull();
    });

    it('HS256이 아닌 알고리즘으로 서명한 토큰은 같은 키여도 거절해요', () => {
      const token = jwt.sign(
        { userId: 1 },
        { secret: USER_ACCESS_SECRET, expiresIn: 60, algorithm: 'HS512' },
      );

      expect(service.verifyUserAccessToken(token)).toBeNull();
    });

    it('키가 맞아도 payload 모양이 틀리면 거절해요', () => {
      const withoutUserId = jwt.sign({ foo: 1 }, { secret: USER_ACCESS_SECRET, expiresIn: 60 });
      const stringUserId = jwt.sign({ userId: '1' }, { secret: USER_ACCESS_SECRET, expiresIn: 60 });
      const refreshWithoutFia = jwt.sign(
        { userId: 1 },
        { secret: USER_REFRESH_SECRET, expiresIn: 60 },
      );
      const adminWithUserId = jwt.sign(
        { userId: 1 },
        { secret: ADMIN_ACCESS_SECRET, expiresIn: 60 },
      );

      expect(service.verifyUserAccessToken(withoutUserId)).toBeNull();
      expect(service.verifyUserAccessToken(stringUserId)).toBeNull();
      expect(service.verifyUserRefreshToken(refreshWithoutFia)).toBeNull();
      expect(service.verifyAdminAccessToken(adminWithUserId)).toBeNull();
    });
  });

  describe('만료와 시계 차이 여유(30초)', () => {
    it('만료 직후 30초 안(29초)은 통과하고 30초가 지나면 거절해요', () => {
      const token = service.generateUserAccessToken(1);

      vi.setSystemTime(new Date(START.getTime() + (USER_ACCESS_TTL + 29) * 1000));
      expect(service.verifyUserAccessToken(token)).not.toBeNull();

      vi.setSystemTime(new Date(START.getTime() + (USER_ACCESS_TTL + 30) * 1000));
      expect(service.verifyUserAccessToken(token)).toBeNull();
    });

    it('만료 전에는 계속 통과해요', () => {
      const token = service.generateAdminAccessToken(1);

      vi.setSystemTime(new Date(START.getTime() + (ADMIN_ACCESS_TTL - 1) * 1000));
      expect(service.verifyAdminAccessToken(token)).not.toBeNull();
    });
  });

  describe('refresh 90일 상한', () => {
    it('처음 로그인(fia)이 89일 전이면 통과하고 fia를 그대로 돌려줘요', () => {
      const firstIssuedAt = startSeconds - 89 * DAY;
      const token = service.generateUserRefreshToken(1, firstIssuedAt);

      expect(service.verifyUserRefreshToken(token)?.fia).toBe(firstIssuedAt);
    });

    it('처음 로그인(fia)이 91일 전이면 토큰이 새것이어도 거절해요', () => {
      const token = service.generateUserRefreshToken(1, startSeconds - 91 * DAY);

      expect(service.verifyUserRefreshToken(token)).toBeNull();
    });

    it('갱신할 때 fia를 그대로 넘기면 새 토큰도 처음 로그인 시각을 유지해요', () => {
      const first = service.generateUserRefreshToken(1);
      const firstPayload = service.verifyUserRefreshToken(first);

      vi.setSystemTime(new Date(START.getTime() + 10 * DAY * 1000));
      const renewed = service.generateUserRefreshToken(1, firstPayload?.fia);
      const renewedPayload = service.verifyUserRefreshToken(renewed);

      expect(renewedPayload?.fia).toBe(startSeconds);
      expect(renewedPayload?.iat).toBe(startSeconds + 10 * DAY);
    });
  });
});
