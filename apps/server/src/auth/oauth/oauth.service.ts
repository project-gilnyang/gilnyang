// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 소셜 로그인 "시작"과 "콜백" 처리 (6단계)
// 📍 이 파일: apps/server/src/auth/oauth/oauth.service.ts
// 🔗 협력 및 연결 — oauth.controller.ts가 부르고, OAuthStateService · NaverClient · KakaoClient · CookieService · OAuthLoginService를 이어 붙여요.
// 📚 근거 — 01 §6.2 소셜 로그인 · 가입. 중프 social-auth.controller.js의 googleLogin · googleCallback과 같은 흐름이에요.
//
// 브라우저가 주소를 이동하는 흐름(<a href>)이라 JSON 오류를 내지 않아요. 모든 결과를 "이동할 주소"로 돌려주고,
// 실제 이동(res.redirect)은 컨트롤러가 해요.
//
//   startLogin     로그인 버튼 → state·PKCE 만들기 → 임시 쿠키 2개 심기 → 소셜(네이버·카카오) 로그인 주소를 돌려줘요
//   handleCallback 소셜에서 돌아옴 → 쿠키 읽고 바로 지우기 → state 검증 → 소셜에 아이디 묻기
//                  → OAuthLoginService(재가입 차단·가입·쿠키 발급) → 이동 주소를 돌려줘요
//
// 실패 때 이동 주소 (정책 01 §6.2)
//   사용자가 소셜 화면에서 취소        → /login                       (안내 없이 ⓪에 그대로)
//   그 밖의 모든 실패                 → /login?error=LOGIN_FAILED     (⓪-1 스낵바 "로그인에 실패했어요. 다시 시도해 주세요.")
//   재가입 차단 · 정지 · 성공          → OAuthLoginService가 정한 주소
// ══════════════════════════════════════════════════════════════

import { HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { CookieService } from '../cookie.service.js';
import { KakaoClient } from './kakao.client.js';
import { NaverClient } from './naver.client.js';
import { OAuthLoginService } from './oauth-login.service.js';
import { OAuthStateService, type OAuthProvider } from './oauth-state.service.js';

// 소셜 서비스마다 다른 부분(주소·응답 모양)을 감싼 클라이언트가 공통으로 가진 두 메서드예요(NaverClient · KakaoClient).
// state는 네이버 토큰 요청에만 쓰여서 카카오는 받기만 하고 보내지 않아요(그래서 선택 값이에요).
type SocialClient = {
  buildAuthorizeUrl(input: { state: string; codeChallenge: string }): string;
  fetchSocialId(input: { code: string; state?: string; codeVerifier: string }): Promise<string>;
};

const LOGIN_PATH = '/login';
const LOGIN_FAILED_PATH = '/login?error=LOGIN_FAILED';

// 쿼리스트링 값은 문자열이 아닐 수 있어요(?code=a&code=b 는 배열). 비어 있지 않은 문자열만 인정해요.
const asNonEmptyString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined;

@Injectable()
export class OAuthService {
  readonly #logger = new Logger(OAuthService.name);

  constructor(
    private readonly naverClient: NaverClient,
    private readonly kakaoClient: KakaoClient,
    private readonly oauthStateService: OAuthStateService,
    private readonly cookieService: CookieService,
    private readonly oauthLoginService: OAuthLoginService,
  ) {}

  // 로그인 시작: 소셜 서비스(네이버·카카오)의 로그인 화면 주소를 돌려줘요.
  startLogin({
    provider,
    returnTo,
    res,
  }: {
    provider: string;
    returnTo: unknown; // 쿼리 ?returnTo= 값. 이상한 값이면 createState가 '/'로 바꿔요
    res: Response;
  }): string {
    const social = this.#resolveProvider(provider);

    // state(서명된 쪽지) · codeChallenge → 소셜 서비스로 보내요 / codeVerifier · transactionNonce → 보내지 않고 쿠키에만 둬요
    const { state, codeChallenge, codeVerifier, transactionNonce } =
      this.oauthStateService.createState({ provider: social.provider, returnTo });
    this.cookieService.setOAuthCookies(res, { codeVerifier, transactionNonce });

    return social.client.buildAuthorizeUrl({ state, codeChallenge });
  }

  // 콜백: 소셜 서비스(네이버·카카오)에서 돌아온 사용자를 처리하고 이동할 주소를 돌려줘요.
  // 어떤 이유로 실패하든 오류를 던지지 않고 /login 으로 가는 주소를 돌려줘요(사용자가 JSON 화면을 보지 않게).
  async handleCallback({
    provider,
    query,
    req,
    res,
  }: {
    provider: string;
    query: { code?: unknown; state?: unknown; error?: unknown };
    req: Request;
    res: Response;
  }): Promise<string> {
    const social = this.#resolveProvider(provider);

    // 쿠키는 읽자마자 지워요. 중간에 실패해도 브라우저에 쿠키를 남기지 않음
    const { codeVerifier, transactionNonce } = this.cookieService.getOAuthCookies(req);
    this.cookieService.clearOAuthCookies(res);

    // 사용자가 소셜 화면에서 취소하면 ?error=access_denied 가 와요(네이버·카카오 모두 같아요). 안내 없이 로그인 화면으로 돌려보내요.
    if (asNonEmptyString(query.error)) {
      return LOGIN_PATH;
    }

    try {
      const code = asNonEmptyString(query.code);
      const state = asNonEmptyString(query.state);

      // state가 진짜인지(서명·10분·같은 브라우저의 쿠키와 짝) 먼저 확인해요. 이게 통과해야 code를 소셜 서비스에 보내요.
      const transaction = this.oauthStateService.verifyState({
        state,
        provider: social.provider,
        transactionNonce: transactionNonce ?? undefined,
        codeVerifier: codeVerifier ?? undefined,
      });
      if (!transaction || !code || !state || !codeVerifier) {
        return LOGIN_FAILED_PATH;
      }

      // 소셜 서비스에 code를 보내 이 사람의 고유 아이디를 받아요
      const socialId = await social.client.fetchSocialId({ code, state, codeVerifier });

      // 재가입 차단 확인 → (신규면 가입) → 쿠키 발급 → 이동 주소
      return await this.oauthLoginService.login({
        provider: transaction.provider,
        socialId,
        returnTo: transaction.returnTo,
        res,
      });
    } catch (error) {
      this.#logFailure(provider, error);
      return LOGIN_FAILED_PATH;
    }
  }

  // 주소의 :provider 글자를 "쓸 수 있는 소셜 서비스 이름 + 그 서비스의 클라이언트"로 바꿔요. 지원하지 않으면 404예요.
  // 새 소셜 서비스를 열 때는 여기에 `if (provider === '이름') return ...` 한 줄과 클라이언트를 더하면 돼요.
  #resolveProvider(provider: string): { provider: OAuthProvider; client: SocialClient } {
    if (provider === 'naver') {
      return { provider, client: this.naverClient };
    }
    if (provider === 'kakao') {
      return { provider, client: this.kakaoClient };
    }
    throw new NotFoundException();
  }

  // 실패 원인을 서버 로그에만 남겨요. code·state·토큰·Secret은 오류 객체에 있어도 찍지 않아요.
  //   HttpException(네이버·카카오 호출 실패 등)은 우리가 쓴 고정 문구라 메시지만 남기고 그 밖의 오류(DB 등)는 종류와 SQL 상태 코드만 남겨요.
  #logFailure(provider: string, error: unknown): void {
    if (error instanceof HttpException) {
      this.#logger.warn(`소셜 로그인 실패 (${provider}): ${error.getStatus()} ${error.message}`);
      return;
    }

    const name = error instanceof Error ? error.name : typeof error;
    const sqlState = (error as { sqlState?: unknown } | null)?.sqlState;
    this.#logger.error(
      `소셜 로그인 중 예상 못 한 오류 (${provider}): ${name}${typeof sqlState === 'string' ? ` sqlState=${sqlState}` : ''}`,
    );
  }
}
