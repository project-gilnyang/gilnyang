// 👤 담당: A — 어드민 로그인 서비스 시험 (가짜 저장소·토큰·쿠키, 진짜 bcrypt)
// 확인하는 것: 성공하면 쿠키 발급, 이메일이 없든 비밀번호가 틀리든 같은 401, 없는 이메일도 비밀번호 비교를 한다.
import { UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CookieService } from '../../auth/cookie.service.js';
import type { TokenService } from '../../auth/token.service.js';
import { getAccessLogAdminId } from '../admin-access-log/admin-access-log.locals.js';
import type { AdminAuthRepository } from './auth.repository.js';
import { ADMIN_LOGIN_FAILED_MESSAGE, AdminAuthService } from './auth.service.js';

const PASSWORD = 'correct-horse-battery';
// 시험이 빨라지도록 비용 4로 해시해요(서비스가 가짜 해시를 만드는 비용과는 별개).
const ADMIN = { id: 7, email: 'admin@example.com', passwordHash: bcrypt.hashSync(PASSWORD, 4) };

describe('AdminAuthService', () => {
  const repository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
  };
  const tokenService = { generateAdminAccessToken: vi.fn() };
  const cookieService = { setAdminCookies: vi.fn(), clearAdminCookies: vi.fn() };
  const res = {} as Response;
  let service: AdminAuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    repository.findByEmail.mockImplementation(async (email: string) =>
      email === ADMIN.email ? ADMIN : null,
    );
    repository.findById.mockImplementation(async (id: number) => (id === ADMIN.id ? ADMIN : null));
    tokenService.generateAdminAccessToken.mockReturnValue('token-for-admin');
    service = new AdminAuthService(
      repository as unknown as AdminAuthRepository,
      tokenService as unknown as TokenService,
      cookieService as unknown as CookieService,
    );
  });

  describe('login', () => {
    it('이메일과 비밀번호가 맞으면 어드민 id로 토큰을 만들어 쿠키에 담고 id를 돌려줘요', async () => {
      const result = await service.login({ email: ADMIN.email, password: PASSWORD }, res);

      expect(result).toEqual({ id: 7 });
      expect(tokenService.generateAdminAccessToken).toHaveBeenCalledWith(7);
      expect(cookieService.setAdminCookies).toHaveBeenCalledWith(res, {
        accessToken: 'token-for-admin',
      });
    });

    it('접속기록(D21)을 위해 로그인에 성공한 운영자 id를 응답에 맡겨 둬요', async () => {
      const locals = { locals: {} } as unknown as Response;

      await service.login({ email: ADMIN.email, password: PASSWORD }, locals);

      expect(getAccessLogAdminId(locals)).toBe(7);
    });

    it('로그인에 실패하면 접속기록용 운영자 id를 맡겨 두지 않아요', async () => {
      const locals = { locals: {} } as unknown as Response;

      await service.login({ email: ADMIN.email, password: 'wrong' }, locals).catch(() => {});
      await service
        .login({ email: 'nobody@example.com', password: PASSWORD }, locals)
        .catch(() => {});

      expect(getAccessLogAdminId(locals)).toBeNull();
    });

    it('비밀번호가 틀리면 401과 정책 문구이고 쿠키를 만들지 않아요', async () => {
      const attempt = service.login({ email: ADMIN.email, password: 'wrong' }, res);

      await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(attempt).rejects.toMatchObject({ message: ADMIN_LOGIN_FAILED_MESSAGE });
      expect(cookieService.setAdminCookies).not.toHaveBeenCalled();
      expect(tokenService.generateAdminAccessToken).not.toHaveBeenCalled();
    });

    it('없는 이메일도 똑같은 401과 문구예요(계정이 있는지 알 수 없어요)', async () => {
      const attempt = service.login({ email: 'nobody@example.com', password: PASSWORD }, res);

      await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(attempt).rejects.toMatchObject({ message: ADMIN_LOGIN_FAILED_MESSAGE });
      expect(cookieService.setAdminCookies).not.toHaveBeenCalled();
    });

    it('없는 이메일일 때도 비밀번호 비교를 한 번 해서 응답 시간 차이를 줄여요', async () => {
      const compareSpy = vi.spyOn(bcrypt, 'compare');

      await service.login({ email: 'nobody@example.com', password: PASSWORD }, res).catch(() => {});

      expect(compareSpy).toHaveBeenCalledTimes(1);
      // 가짜 해시와 비교했을 뿐, 진짜 운영자 해시로 비교하지 않았어요.
      expect(compareSpy.mock.calls[0]?.[1]).not.toBe(ADMIN.passwordHash);
      compareSpy.mockRestore();
    });
  });

  describe('logout', () => {
    it('어드민 쿠키를 지워요', () => {
      service.logout(res);

      expect(cookieService.clearAdminCookies).toHaveBeenCalledWith(res);
    });
  });

  describe('getMe', () => {
    it('운영자 이메일을 돌려줘요', async () => {
      await expect(service.getMe(7)).resolves.toEqual({ email: ADMIN.email });
    });

    it('운영자가 지워졌으면 401이에요', async () => {
      await expect(service.getMe(999)).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
