import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { TOKEN_CLOCK_TOLERANCE_SECONDS } from '../common/constants/auth-constant.js';
import type { Env } from '../config/env.validation.js';

// 토큰 안에 들어가는 값(정책 01 §6.3). role·status는 넣지 않아요(가드가 매 요청 DB에서 읽어요).
//   userId·adminId: 사용자·어드민 id (정책은 sub라고 적었지만 userId·adminId로 쓰기로 했어요 — 사용자 결정, 정책 미개정)
//   iat: 발급 시각, exp: 만료 시각(초 단위 시간). 둘 다 sign이 자동으로 넣어요.
//   fia: 처음 로그인한 시각(초). refresh를 갱신해도 그대로 옮겨 적어 90일 상한을 계산해요.
export type UserAccessPayload = { userId: number; iat: number; exp: number };
export type UserRefreshPayload = UserAccessPayload & { fia: number };
export type AdminAccessPayload = { adminId: number; iat: number; exp: number };

const JWT_ALGORITHM = 'HS256';

const nowInSeconds = () => Math.floor(Date.now() / 1000);

@Injectable()
export class TokenService {
  //readonly #: 클래스 밖에서 읽거나 바꿀 수 없어요
  readonly #userAccessSecret;
  readonly #userRefreshSecret;
  readonly #adminAccessSecret;
  readonly #userAccessTtl;
  readonly #userRefreshTtl;
  readonly #userRefreshMaxLifetime;
  readonly #adminAccessTtl;

  //JwtService, ConfigService는 NestJS가 주입해 줘요
  constructor(
    private readonly jwtService: JwtService,
    config: ConfigService<Env, true>,
  ) {
    //{infer: true} -> 환경변수 검사 규칙(env.validation.ts)대로 타입이 정해져요
    this.#userAccessSecret = config.get('JWT_USER_ACCESS_SECRET_KEY', { infer: true });
    this.#userRefreshSecret = config.get('JWT_USER_REFRESH_SECRET_KEY', { infer: true });
    this.#adminAccessSecret = config.get('JWT_ADMIN_ACCESS_SECRET_KEY', { infer: true });
    this.#userAccessTtl = config.get('JWT_USER_ACCESS_TTL_SECONDS', { infer: true });
    this.#userRefreshTtl = config.get('JWT_USER_REFRESH_TTL_SECONDS', { infer: true });
    this.#userRefreshMaxLifetime = config.get('JWT_USER_REFRESH_MAX_LIFETIME_SECONDS', {
      infer: true,
    });
    this.#adminAccessTtl = config.get('JWT_ADMIN_ACCESS_TTL_SECONDS', { infer: true });
  }

  // ── 발급: id만 받아요

  //사용자 access 토큰 (기본 30분)
  generateUserAccessToken(userId: number): string {
    return this.jwtService.sign(
      { userId },
      { secret: this.#userAccessSecret, expiresIn: this.#userAccessTtl, algorithm: JWT_ALGORITHM },
    );
  }

  //사용자 refresh 토큰 (기본 14일)
  //firstIssuedAt: 처음 로그인한 시각. 로그인 때는 생략(지금), 갱신 때는 기존 refresh의 fia를 그대로 넘겨요.
  generateUserRefreshToken(userId: number, firstIssuedAt: number = nowInSeconds()): string {
    return this.jwtService.sign(
      { userId, fia: firstIssuedAt },
      {
        secret: this.#userRefreshSecret,
        expiresIn: this.#userRefreshTtl,
        algorithm: JWT_ALGORITHM,
      },
    );
  }

  //어드민 access 토큰 (기본 8시간, refresh 없음)
  generateAdminAccessToken(adminId: number): string {
    return this.jwtService.sign(
      { adminId },
      {
        secret: this.#adminAccessSecret,
        expiresIn: this.#adminAccessTtl,
        algorithm: JWT_ALGORITHM,
      },
    );
  }

  // ── 검증: 실패(위조·만료·형식 오류)는 예외가 아니라 null

  verifyUserAccessToken(token: string): UserAccessPayload | null {
    const payload = this.#verify(token, this.#userAccessSecret);
    if (!payload || !Number.isInteger(payload.userId)) {
      return null;
    }
    return payload as UserAccessPayload;
  }

  verifyUserRefreshToken(token: string): UserRefreshPayload | null {
    const payload = this.#verify(token, this.#userRefreshSecret);
    if (!payload || !Number.isInteger(payload.userId) || !Number.isInteger(payload.fia)) {
      return null;
    }
    //처음 로그인부터 최대 90일. 갱신을 거듭해도 이 상한은 넘지 못해요(무한 연장 방지)
    if (nowInSeconds() - (payload.fia as number) > this.#userRefreshMaxLifetime) {
      return null;
    }
    return payload as UserRefreshPayload;
  }

  verifyAdminAccessToken(token: string): AdminAccessPayload | null {
    const payload = this.#verify(token, this.#adminAccessSecret);
    if (!payload || !Number.isInteger(payload.adminId)) {
      return null;
    }
    return payload as AdminAccessPayload;
  }

  //서명·만료·알고리즘을 확인하고 payload를 돌려줘요. 실패하면 null.
  //clockTolerance: 서버와 브라우저의 시계 차이를 감안한 여유(30초)
  #verify(token: string, secret: string): Record<string, unknown> | null {
    try {
      return this.jwtService.verify<Record<string, unknown>>(token, {
        secret,
        algorithms: [JWT_ALGORITHM],
        clockTolerance: TOKEN_CLOCK_TOLERANCE_SECONDS,
      });
    } catch {
      return null;
    }
  }
}
