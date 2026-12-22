// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 카카오 소셜 로그인 연동 (카카오 서버와 주고받는 일만 해요)
// 📍 이 파일: apps/server/src/auth/oauth/kakao.client.ts
// 🔗 협력 및 연결 — oauth.service.ts가 이 클래스를 불러 써요(로그인 처리·가입은 거기서). 요청 보내기는 social-request.ts를 같이 써요.
// 📚 근거 — 01 §6.2 소셜 로그인 · 가입. 카카오 개발자 문서 "카카오 로그인 REST API"(2026-12-22 확인). naver.client.ts와 같은 모양이에요.
//
// 이 파일이 하는 일 (딱 두 가지)
//   1) 카카오 로그인 화면으로 보낼 주소 만들기       → buildAuthorizeUrl
//   2) 돌아온 code로 카카오에 물어 "회원번호" 알아내기 → fetchSocialId
//
// 하지 않는 일 (정책 01 §6.2)
//   - 닉네임 · 이메일 · 프로필 사진은 받지 않아요. 계정 구분은 카카오가 주는 회원번호(id) 하나만 써요.
//     (회원번호는 동의 항목을 따로 설정하지 않아도 항상 내려와요.)
//   - 가입 · 닉네임 · 쿠키 발급은 이 파일이 아니라 oauth.service.ts · oauth-login.service.ts가 해요.
//
// 네이버와 다른 점 (카카오 문서 기준)
//   - 토큰 요청에 redirect_uri가 꼭 들어가요(로그인 시작 때 쓴 값과 같아야 해요). 네이버는 안 보내요.
//   - 토큰 요청에 state를 보내지 않아요(state 검증은 우리 서버가 콜백에서 이미 끝내요).
//   - 회원번호 응답이 { id: 숫자 } 모양이에요(네이버는 { response: { id: 문자열 } }).
//   - 카카오 앱은 "클라이언트 시크릿"이 켜져 있는 게 기본이라 토큰 요청에 client_secret을 보내요.
//
// ⚠️ PKCE(code_challenge · code_verifier): 카카오 문서의 로그인 요청·토큰 요청 표에는 이름이 없어요.
//    우리는 네이버와 같은 방식으로 보내요. 카카오가 모르는 값이면 무시하고, 알면 검사해요. 실제 로그인으로 확인이 필요해요.

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../../config/env.validation.js';
import { requestSocialJson, socialLoginFailedError } from './social-request.js';

// 카카오 주소 (카카오 개발자 문서 "카카오 로그인 REST API")
const KAKAO_AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
const KAKAO_TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const KAKAO_PROFILE_URL = 'https://kapi.kakao.com/v2/user/me';

// 카카오가 보내는 응답을 검사할 zod 스키마 두 개
//   - 토큰 응답:  { access_token: 비어 있지 않은 문자열 }
//   - 회원 정보:  { id: 양의 정수 }  ← 회원번호(Long)는 JSON에서 숫자로 와요
// 필요한 값만 꺼내요. 닉네임·이메일 같은 다른 필드는 스키마에 넣지 않아요(받지 않는다는 뜻).
const accessTokenResponseSchema = z.object({
  access_token: z.string().min(1),
});

// 자바스크립트 숫자는 2^53까지만 정확해요. 그보다 큰 번호는 뒷자리가 바뀔 수 있어서(다른 사람과 섞임)
// zod의 .int()가 "안전한 정수 범위"만 받아 걸러 줘요(시험으로 확인).
const kakaoProfileSchema = z.object({
  id: z.number().int().positive(),
});

@Injectable()
export class KakaoClient {
  // 생성자에서 환경변수 3개를 읽어요: KAKAO_CLIENT_ID(REST API 키) · KAKAO_CLIENT_SECRET · KAKAO_REDIRECT_URI
  // readonly #이름 으로 클래스 밖에서 못 보게 해요. Secret은 로그에 절대 찍지 않아요.
  readonly #clientId;
  readonly #clientSecret;
  readonly #redirectUri;
  constructor(config: ConfigService<Env, true>) {
    this.#clientId = config.get('KAKAO_CLIENT_ID', { infer: true });
    this.#clientSecret = config.get('KAKAO_CLIENT_SECRET', { infer: true });
    this.#redirectUri = config.get('KAKAO_REDIRECT_URI', { infer: true });
  }

  // 카카오 로그인 화면으로 보낼 주소를 만들어요.
  // state·codeChallenge는 만드는 쪽(OAuthService)이 넘겨줘요. 여기서는 받아서 붙이기만 해요.
  buildAuthorizeUrl({ state, codeChallenge }: { state: string; codeChallenge: string }): string {
    // URLSearchParams: 값을 주소에 넣을 수 있는 모양으로 바꿔 줘요(특수문자가 안전하게 인코딩돼요).
    const params = new URLSearchParams({
      response_type: 'code', // "인가 코드(code)를 달라"는 고정 문구
      client_id: this.#clientId, // 우리 앱이 누구인지(REST API 키)
      redirect_uri: this.#redirectUri, // 로그인 후 돌아올 주소(카카오 콘솔에 등록한 값과 같아야 해요)
      state, // 위조·재사용 막는 서명 값(돌아올 때 같은 값인지 서버가 검사)
      code_challenge: codeChallenge, // code_verifier를 해시한 값(PKCE)
      code_challenge_method: 'S256', // challenge를 만든 방식
    });

    return `${KAKAO_AUTHORIZE_URL}?${params.toString()}`;
  }

  // 돌아온 code로 카카오에 물어 회원번호를 알아내요.
  //   ① 토큰 요청(POST, application/x-www-form-urlencoded)  ② 회원 정보 요청(GET)
  // state는 인터페이스를 네이버와 맞추려고 받지만 카카오로 보내지 않아요(카카오 토큰 요청에 없는 값).
  async fetchSocialId({
    code,
    codeVerifier,
  }: {
    code: string;
    state?: string;
    codeVerifier: string;
  }): Promise<string> {
    // ① 토큰 요청: 돌아온 code를 카카오의 access_token으로 바꿔요
    const tokenJson = await requestSocialJson(KAKAO_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', // "code를 토큰으로 바꿔 달라"는 고정 문구
        client_id: this.#clientId, // 환경변수
        client_secret: this.#clientSecret, // 환경변수(카카오 콘솔의 클라이언트 시크릿)
        redirect_uri: this.#redirectUri, // 로그인 시작 때 쓴 값과 같아야 해요(카카오는 여기서 다시 확인해요)
        code, // 카카오가 콜백 주소에 붙여 보낸 인가 코드
        code_verifier: codeVerifier, // 로그인 시작 때 만들어 브라우저 쿠키에 둔 값(PKCE)
      }),
    });
    const token = accessTokenResponseSchema.safeParse(tokenJson);
    if (!token.success) throw socialLoginFailedError();

    // ② 회원 정보 요청: access_token으로 이 사람의 회원번호를 물어요(GET이라 method를 안 적어도 돼요)
    const profileJson = await requestSocialJson(KAKAO_PROFILE_URL, {
      headers: { Authorization: `Bearer ${token.data.access_token}` },
    });
    const profile = kakaoProfileSchema.safeParse(profileJson);
    if (!profile.success) throw socialLoginFailedError();

    // ③ 회원번호만 문자열로 돌려줘요(이 값이 users.social_id가 돼요)
    return String(profile.data.id);
  }
}
