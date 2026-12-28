// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 소셜 로그인 서비스 (5단계)
// 📍 이 파일: apps/server/src/auth/oauth/oauth-login.service.ts
// 🔨 상태:  구현 26.12.22 · 신규 가입 막기(SIGNUP_ENABLED → /login?error=SIGNUP_CLOSED) 추가 26.12.28
//
// 역할: "네이버가 알려준 소셜 아이디(socialId)"를 받은 뒤부터의 일을 해요.
//   (state 검증·네이버 호출은 6단계 컨트롤러가 먼저 끝내고 이 서비스를 불러요)
//
//   ① 재가입 차단 확인   → 막혀 있으면 쿠키 없이 /login?error=REJOIN_BLOCKED 로 보내요 (⓪-2)
//   ② 사용자 찾기/만들기 → 없으면 자동 닉네임으로 가입, 있으면 그 사용자
//      단, 가입이 닫혀 있으면(SIGNUP_ENABLED) 쿠키 없이 /login?error=SIGNUP_CLOSED 로 보내요
//      (시행일 2027-01-27 전 운영에서 팀 밖 신규 가입을 막으려고, 2026-12-28 사용자 결정 · A 동의)
//   ③ 쿠키 발급          → access·refresh 쿠키 2개
//   ④ 어디로 보낼지      → 정지면 /suspended (㊽-2), 아니면 returnTo(없으면 홈)
//
// 정지 계정도 쿠키는 발급해요. ㊽-2 화면의 `로그아웃` 버튼이 쿠키를 지워야 하고,
// 이 버튼(POST /auth/logout)이 로그인 쿠키를 요구하기 때문이에요. (refresh가 정지에 쿠키를 유지하는 것과 같아요)
//
// 브라우저가 주소창으로 이동하는 흐름이라 JSON 오류(403)가 아니라 "이동할 주소"를 돌려줘요.
// 이동(res.redirect)은 6단계 컨트롤러가 해요. 이 서비스는 주소 문자열만 돌려줘요.
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { PrismaService } from '../../database/prisma.service.js';
import type { Env } from '../../config/env.validation.js';
import { TokenService } from '../token.service.js';
import { CookieService } from '../cookie.service.js';
import { AuthRepository } from '../auth.repository.js';
import { createRejoinBlockHash } from '../rejoin-block-hash.js';
import { createAutoNickname } from '../auto-nickname.js';

// 프론트에서 이동할 주소들 (앱 내부 경로라 FRONTEND_URL이 필요 없어요)
const HOME_PATH = '/';
const SUSPENDED_PATH = '/suspended';
const REJOIN_BLOCKED_PATH = '/login?error=REJOIN_BLOCKED';
const SIGNUP_CLOSED_PATH = '/login?error=SIGNUP_CLOSED';

// 가입할 때 닉네임이 겹쳐서 다시 만들어 보는 최대 횟수
const MAX_NICKNAME_ATTEMPTS = 3;

export type OAuthLoginInput = {
  provider: string;
  socialId: string;
  returnTo: string; // OAuthStateService가 이미 검증·정리한 값 ('/' 또는 앱 내부 경로)
  res: Response;
};

@Injectable()
export class OAuthLoginService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authRepository: AuthRepository,
    private readonly tokenService: TokenService,
    private readonly cookieService: CookieService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  // 로그인 전체 흐름. 이동할 주소(문자열)를 돌려줘요.
  //1) 재가입 차단 확인
  async login({ provider, socialId, returnTo, res }: OAuthLoginInput): Promise<string> {
    const salt = this.config.get('WITHDRAWAL_HASH_SALT', { infer: true });
    const hash = createRejoinBlockHash(provider, socialId, salt);
    const rejoinBlock = await this.authRepository.findActiveRejoinBlock(hash, new Date());

    if (rejoinBlock !== null) {
      return REJOIN_BLOCKED_PATH;
    }

    //동일한 소셜 로그인을 한 사용자를 찾고 없으면 로그인 계속 진행
    let user = await this.authRepository.findUserBySocial(provider, socialId);
    if (!user) {
      // 처음 보는 계정인데 가입이 닫혀 있으면 만들지 않아요(기존 회원 · 정지 계정은 위에서 찾았으니 영향 없음)
      if (!this.#isSignupEnabled()) {
        return SIGNUP_CLOSED_PATH;
      }
      user = await this.#signUp(provider, socialId);
    }

    //새로 로그인 된 소셜 계정 유저에게 쿠키 지급
    const accessToken = this.tokenService.generateUserAccessToken(user.id);
    const refreshToken = this.tokenService.generateUserRefreshToken(user.id);
    this.cookieService.setUserCookies(res, { accessToken, refreshToken });

    //정지된 계정이 다시 로그인 할 수 있으므로 status 검사를 진행
    //최종 로그인 되면 '/' 홈화면으로 보냄
    if (user.status === 'SUSPENDED') {
      return SUSPENDED_PATH;
    }
    return returnTo || HOME_PATH;
  }

  // 가입 허용 여부. SIGNUP_ENABLED가 없으면 운영만 닫고 개발 · 테스트는 열어 둬요.
  #isSignupEnabled(): boolean {
    const configured = this.config.get('SIGNUP_ENABLED', { infer: true });
    if (configured !== undefined) {
      return configured;
    }
    return this.config.get('NODE_ENV', { infer: true }) !== 'production';
  }

  // 신규 가입일 경우: 자동 닉네임 생성(중복인지 확인)
  async #signUp(provider: string, socialId: string) {
    for (let attempt = 1; attempt <= MAX_NICKNAME_ATTEMPTS; attempt++) {
      // a) 닉네임 만들기: DB에 없는 닉네임을 찾아줘요 (겹치면 숫자를 붙여요)
      const nickname = await createAutoNickname((n) => this.authRepository.isNicknameTaken(n));

      //try-catch 로 DB에 저장
      try {
        // b) 저장: 시도마다 새 트랜잭션이에요. UNIQUE 위반이 난 트랜잭션은 다시 못 쓰기 때문이에요.
        return await this.prisma.db.transaction((tx) =>
          this.authRepository.createUser(tx, { provider, socialId, nickname }),
        );
      } catch (error) {
        const violation = getUniqueViolation(error);

        // d-1) 닉네임이 그 사이에 다른 사람과 겹침 → 새 닉네임으로 다시 시도
        if (violation === 'NICKNAME') {
          continue;
        }

        // d-2) 같은 소셜 계정이 방금 가입됨(같은 사람의 동시 요청) → 가입은 이미 끝났으니 그 사용자로 로그인
        if (violation === 'SOCIAL') {
          const existing = await this.authRepository.findUserBySocial(provider, socialId);
          if (existing) {
            return existing;
          }
        }

        // 그 밖의 오류(DB 오류 등)는 그대로 던져요
        throw error;
      }
    }

    // e) 닉네임이 3번 연속 겹침 (거의 없는 일)
    throw new Error('자동 닉네임이 계속 겹쳐서 가입하지 못했어요.');
  }
}

// DB 오류가 "UNIQUE 위반"인지, 어느 UNIQUE인지 알려줘요. (오류 모양은 어제 공용 개발 DB에서 확인했어요)
//   sqlState '23505' = UNIQUE 위반, constraint = 제약 이름(뒤에 해시가 붙어서 앞부분으로 비교해요)
//   uq_users_nickname_… → 닉네임, uq_users_social_… → 소셜 계정(provider+social_id)
function getUniqueViolation(error: unknown): 'NICKNAME' | 'SOCIAL' | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const { sqlState, constraint } = error as { sqlState?: unknown; constraint?: unknown };
  if (sqlState !== '23505' || typeof constraint !== 'string') {
    return null;
  }

  if (constraint.startsWith('uq_users_nickname')) {
    return 'NICKNAME';
  }
  if (constraint.startsWith('uq_users_social')) {
    return 'SOCIAL';
  }
  return null;
}
