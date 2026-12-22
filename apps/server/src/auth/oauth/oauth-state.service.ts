// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 소셜 로그인 state · PKCE 만들기와 검증
// 📍 이 파일: apps/server/src/auth/oauth/oauth-state.service.ts
// 🔗 협력 및 연결 — oauth.controller.ts(로그인 시작 · 콜백)가 이 서비스를 불러 써요. NaverClient와는 서로 모르게 분리돼 있어요.
// 📚 근거 — 01 §6.2 소셜 로그인 · 가입(returnTo 약속 포함). 중프 참고: oauth-state.provider.js
//
// 값이 어디에 가는지
//   state          → 네이버로 보냈다가 콜백 주소로 돌려받아요 (서명이 들어 있어서 위조하면 검사에서 걸려요)
//   code_challenge → 네이버로 보내요 (code_verifier를 해시한 값)
//   code_verifier  → 네이버로 보내지 않아요. 브라우저 쿠키(HttpOnly)에만 보관해요 (콜백 때 토큰 요청에 써요)
//   nonce          → state 안에 하나, 브라우저 쿠키에 하나. 콜백 때 둘이 같은지 비교해요(다른 브라우저가 가져온 state 거절)
//
// 쿠키를 심고 읽고 지우는 일은 이 파일이 하지 않아요(CookieService에서 해요).

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.validation.js';

// 소셜 서비스 이름. 정책 06의 :provider 자리에 들어갈 값이에요(카카오는 카카오 작업 때 연결해요).
export type OAuthProvider = 'naver' | 'kakao';

// state의 유효 시간: 10분. 로그인 화면에 오래 머물다 돌아와도 되는 정도로, 중프와 같은 값이에요.
const STATE_TTL_MS = 10 * 60 * 1000;

// state 안에 넣는 쪽지 내용이에요. JSON으로 바꿔 base64url로 인코딩해서 state의 앞부분이 돼요.
type StatePayload = {
  provider: OAuthProvider;
  returnTo: string;
  transactionNonce: string; // 일회용 무작위 번호(쿠키에도 같은 값을 넣어요)
  codeChallenge: string; // code_verifier를 해시한 값(쿠키의 verifier와 짝이 맞는지 콜백에서 확인해요)
  issuedAt: number; // 발급 시각(ms). 10분 제한에 써요
};

// 두 문자열이 같은지 비교해요. 일반 ===는 달라지는 지점에서 바로 끝나서 걸린 시간으로 값을 추측당할 수 있어
// (타이밍 공격), 걸리는 시간이 같은 timingSafeEqual을 써요. 이 함수는 길이가 다르면 오류를 던지니 길이를 먼저 비교해요.
const safeEqual = (left: string, right: string): boolean => {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
};

@Injectable()
export class OAuthStateService {
  readonly #secret;

  constructor(config: ConfigService<Env, true>) {
    this.#secret = config.get('OAUTH_STATE_SECRET', { infer: true });
  }

  // 로그인을 시작할 때 불러요. (로그인 시작 컨트롤러가 호출)
  // 돌려주는 값:
  //   state, codeChallenge → 네이버로 보낼 주소에 넣어요(NaverClient.buildAuthorizeUrl)
  //   codeVerifier, transactionNonce → 쿠키에 보관해요(네이버로는 안 보내요)
  createState({ provider, returnTo }: { provider: OAuthProvider; returnTo?: unknown }): {
    state: string;
    codeVerifier: string;
    codeChallenge: string;
    transactionNonce: string;
  } {
    // 43자 무작위 비밀값(네이버 조건: 43~128자). 이것을 SHA-256으로 해시한 것이 code_challenge예요.
    const codeVerifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');

    const payload: StatePayload = {
      provider,
      returnTo: this.normalizeReturnTo(returnTo),
      transactionNonce: randomBytes(32).toString('base64url'),
      codeChallenge,
      issuedAt: Date.now(),
    };

    // 내용과 서명을 '.'으로 이어요: state = "내용.서명"
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');

    return {
      state: `${encodedPayload}.${this.#sign(encodedPayload)}`,
      codeVerifier,
      codeChallenge,
      transactionNonce: payload.transactionNonce,
    };
  }

  // 콜백으로 돌아왔을 때 불러요. (콜백 컨트롤러가 호출)
  //   state            = 콜백 주소의 ?state=...
  //   transactionNonce, codeVerifier = 쿠키에서 읽은 값
  // 진짜면 { provider, returnTo }를, 하나라도 이상하면 null을 돌려줘요. 오류를 던지지 않아요(왜 틀렸는지 알려 주지 않아요).
  verifyState({
    state,
    provider,
    transactionNonce,
    codeVerifier,
  }: {
    state: string | undefined;
    provider: OAuthProvider;
    transactionNonce: string | undefined;
    codeVerifier: string | undefined;
  }): { provider: OAuthProvider; returnTo: string } | null {
    if (!state || !provider || !transactionNonce || !codeVerifier) {
      return null;
    }

    // "내용.서명" 두 조각이어야 해요
    const [encodedPayload, signature, ...extraParts] = state.split('.');
    if (!encodedPayload || !signature || extraParts.length > 0) {
      return null;
    }

    // 서명이 다르면 내용이 바뀌었거나 우리가 만든 state가 아니에요
    if (!safeEqual(signature, this.#sign(encodedPayload))) {
      return null;
    }

    try {
      const payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf-8'),
      ) as StatePayload;
      const age = Date.now() - payload.issuedAt;
      // 쿠키의 code_verifier를 해시해서, state에 들어 있는 code_challenge와 짝이 맞는지 확인해요
      const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');

      if (
        payload.provider !== provider ||
        !safeEqual(payload.transactionNonce, transactionNonce) ||
        !safeEqual(payload.codeChallenge, codeChallenge) ||
        !Number.isFinite(age) ||
        age < 0 || // 미래 시각으로 발급된 state는 거절해요
        age > STATE_TTL_MS
      ) {
        return null;
      }

      return {
        provider: payload.provider,
        returnTo: this.normalizeReturnTo(payload.returnTo),
      };
    } catch {
      return null;
    }
  }

  // 로그인 후 이동할 경로를 안전하게 걸러요. 앱 내부 경로만 허용하고, 이상하면 홈('/')을 돌려줘요.
  // 정책 01 §6.2 returnTo 약속: `/`로 시작하고 `//`로 시작하지 않는 값만 허용(외부 주소로 보내는 오픈 리다이렉트 방지).
  // 중프와 달리 FRONTEND_URL과의 origin 비교는 하지 않아요(같은 도메인이라 프론트 주소가 따로 없어요).
  normalizeReturnTo(returnTo: unknown): string {
    if (typeof returnTo !== 'string') {
      return '/';
    }

    const trimmedReturnTo = returnTo.trim();

    // 화면에 보이지 않는 제어문자(줄바꿈·탭 등)가 있는지 글자마다 검사해요: 코드 번호 0x1f 이하 또는 0x7f(DEL)
    const hasControlCharacter = [...trimmedReturnTo].some((character) => {
      const code = character.codePointAt(0);
      return code !== undefined && (code <= 0x1f || code === 0x7f);
    });

    if (
      !trimmedReturnTo.startsWith('/') || // 외부 주소(https://...)를 막아요
      trimmedReturnTo.startsWith('//') || // '//evil.com'은 브라우저가 외부 주소로 읽어요
      trimmedReturnTo.includes('\\') || // '/\evil.com'을 외부 주소로 읽는 브라우저가 있어요
      hasControlCharacter
    ) {
      return '/';
    }

    return trimmedReturnTo;
  }

  // 서명을 만들어요. encodedPayload를 OAUTH_STATE_SECRET으로 HMAC-SHA256 해서 base64url 문자열로 돌려줘요.
  // 비밀키를 아는 서버만 만들 수 있어서, state 내용을 바꾸면 서명이 달라져 위조가 들통나요.
  #sign(encodedPayload: string): string {
    return createHmac('sha256', this.#secret).update(encodedPayload).digest('base64url');
  }
}
