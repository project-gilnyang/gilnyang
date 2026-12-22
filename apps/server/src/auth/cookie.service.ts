import { Env } from '../config/env.validation.js';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response, Request } from 'express';
import { SECOND_IN_MS } from '../common/constants/time.js';
import {
  COOKIE_BASE_NAMES,
  USER_REFRESH_COOKIE_PATH,
  OAUTH_COOKIE_BASE_NAMES,
  OAUTH_COOKIE_PATH,
  OAUTH_COOKIE_TTL_SECONDS,
} from '../common/constants/auth-constant.js';

@Injectable()
export class CookieService {
  readonly #userAccessName: string;
  readonly #userRefreshName: string;
  readonly #adminAccessName: string;
  readonly #baseCookieOptions: CookieOptions;
  readonly #userAccessTtl: number;
  readonly #userRefreshTtl: number;
  readonly #adminAccessTtl: number;
  readonly #oauthVerifierName: string;
  readonly #oauthNonceName: string;

  constructor(config: ConfigService<Env, true>) {
    const prefixEnabled = config.get('AUTH_COOKIE_PREFIX_ENABLED', { infer: true });

    this.#userAccessName = prefixEnabled
      ? `__Host-${COOKIE_BASE_NAMES.userAccess}`
      : COOKIE_BASE_NAMES.userAccess;

    this.#userRefreshName = prefixEnabled
      ? `__Secure-${COOKIE_BASE_NAMES.userRefresh}`
      : COOKIE_BASE_NAMES.userRefresh;

    this.#adminAccessName = prefixEnabled
      ? `__Host-${COOKIE_BASE_NAMES.adminAccess}`
      : COOKIE_BASE_NAMES.adminAccess;

    this.#oauthVerifierName = prefixEnabled
      ? `__Secure-${OAUTH_COOKIE_BASE_NAMES.codeVerifier}`
      : OAUTH_COOKIE_BASE_NAMES.codeVerifier;

    this.#oauthNonceName = prefixEnabled
      ? `__Secure-${OAUTH_COOKIE_BASE_NAMES.transactionNonce}`
      : OAUTH_COOKIE_BASE_NAMES.transactionNonce;

    // 공통으로 들어갈 쿠키 옵션
    this.#baseCookieOptions = {
      httpOnly: true,
      secure: prefixEnabled,
      sameSite: 'lax',
    };

    //토큰 별 유효기간을 주입받아 정의
    this.#userAccessTtl = config.get('JWT_USER_ACCESS_TTL_SECONDS', { infer: true });
    this.#userRefreshTtl = config.get('JWT_USER_REFRESH_TTL_SECONDS', { infer: true });
    this.#adminAccessTtl = config.get('JWT_ADMIN_ACCESS_TTL_SECONDS', { infer: true });
  }

  //User: res에 쿠키 담기, 쿠키 옵션 설정
  setUserCookies(res: Response, tokens: { accessToken: string; refreshToken: string }) {
    const { accessToken, refreshToken } = tokens;

    //AccessToken 쿠키 옵션
    res.cookie(this.#userAccessName, accessToken, {
      ...this.#baseCookieOptions,
      path: '/',
      maxAge: this.#userAccessTtl * SECOND_IN_MS, //30분
    });

    //RefreshToken 쿠키 옵션
    res.cookie(this.#userRefreshName, refreshToken, {
      ...this.#baseCookieOptions,
      path: USER_REFRESH_COOKIE_PATH,
      maxAge: this.#userRefreshTtl * SECOND_IN_MS, // 14일
    });
  }

  //Admin: res에 쿠키 담기, 쿠키 옵션 설정
  setAdminCookies(res: Response, tokens: { accessToken: string }) {
    const { accessToken } = tokens;

    //AccessToken 쿠키 옵션
    res.cookie(this.#adminAccessName, accessToken, {
      ...this.#baseCookieOptions,
      path: '/',
      maxAge: this.#adminAccessTtl * SECOND_IN_MS, //8시간
    });
  }

  //User: 인증 쿠키 삭제 (로그아웃 시)
  clearUserCookies(res: Response) {
    res.clearCookie(this.#userAccessName, {
      ...this.#baseCookieOptions,
      path: '/',
    });
    res.clearCookie(this.#userRefreshName, {
      ...this.#baseCookieOptions,
      path: USER_REFRESH_COOKIE_PATH,
    });
    //clearCookie(토큰이름, 옵션): 옵션은 해당 경로로 들어오는 요청의 쿠키를 지워라 라는 의미로
    //요청의 경로를 적는 자리이다
  }

  //Admin: 쿠키 삭제
  clearAdminCookies(res: Response) {
    res.clearCookie(this.#adminAccessName, {
      ...this.#baseCookieOptions,
      path: '/',
    });
  }

  setOAuthCookies(
    res: Response,
    cookies: { codeVerifier: string; transactionNonce: string },
  ): void {
    res.cookie(this.#oauthVerifierName, cookies.codeVerifier, {
      ...this.#baseCookieOptions,
      path: OAUTH_COOKIE_PATH,
      maxAge: OAUTH_COOKIE_TTL_SECONDS * SECOND_IN_MS,
    });

    res.cookie(this.#oauthNonceName, cookies.transactionNonce, {
      ...this.#baseCookieOptions,
      path: OAUTH_COOKIE_PATH,
      maxAge: OAUTH_COOKIE_TTL_SECONDS * SECOND_IN_MS,
    });
  }

  getOAuthCookies(req: Request): {
    codeVerifier: string | null;
    transactionNonce: string | null;
  } {
    return {
      codeVerifier: req.cookies?.[this.#oauthVerifierName] ?? null,
      transactionNonce: req.cookies?.[this.#oauthNonceName] ?? null,
    };
  }

  clearOAuthCookies(res: Response): void {
    res.clearCookie(this.#oauthVerifierName, {
      ...this.#baseCookieOptions,
      path: OAUTH_COOKIE_PATH,
    });
    res.clearCookie(this.#oauthNonceName, { ...this.#baseCookieOptions, path: OAUTH_COOKIE_PATH });
  }

  // ── 요청에서 토큰 읽기 (가드가 사용). 없으면 null
  getUserAccessToken(req: Request): string | null {
    return req.cookies?.[this.#userAccessName] ?? null;
  }

  getUserRefreshToken(req: Request): string | null {
    return req.cookies?.[this.#userRefreshName] ?? null;
  }

  getAdminAccessToken(req: Request): string | null {
    return req.cookies?.[this.#adminAccessName] ?? null;
  }
}
