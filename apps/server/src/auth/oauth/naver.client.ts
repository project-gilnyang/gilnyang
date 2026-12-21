// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 네이버 소셜 로그인 연동 (네이버 서버와 주고받는 일만 해요)
// 📍 이 파일: apps/server/src/auth/oauth/naver.client.ts
// 🔨 상태: TODO 뼈대 — 직접 채워 주세요. 시험(naver.client.test.ts)은 Claude가 작성해요.
// 🔗 협력 및 연결 — 이후 단계의 oauth.service.ts가 이 클래스를 불러 써요(로그인 처리·가입은 거기서).
// 📚 근거 — 01 §6.2 소셜 로그인 · 가입. 중프 참고: social-auth.service.js(requestSocialJson · parseSocialResponse)
//
// 이 파일이 하는 일 (딱 두 가지)
//   1) 네이버 로그인 화면으로 보낼 주소 만들기      → buildAuthorizeUrl
//   2) 돌아온 code로 네이버에 물어 "고유 ID" 알아내기 → fetchSocialId
//
// 하지 않는 일 (정책 01 §6.2)
//   - 이름 · 이메일 · 별명 · 프로필 사진은 받지 않아요. 계정 구분은 네이버가 주는 고유 ID 하나만 써요.
//   - 가입 · 닉네임 · 쿠키 발급은 이 파일이 아니라 oauth.service.ts가 해요.
//
// ⚠️ 네이버 API 주소와 파라미터 이름은 공식 문서를 직접 읽지 못해 아는 값으로 적었어요.
//    구현하기 전에 네이버 개발자센터 문서와 꼭 대조해 주세요. (PKCE는 개발자센터 가이드 3.5.8로 확인됨)

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.validation.js';
import { z } from 'zod';

// 네이버 주소 (문서와 대조해서 확인)
const NAVER_AUTHORIZE_URL = 'https://nid.naver.com/oauth2.0/authorize';
const NAVER_TOKEN_URL = 'https://nid.naver.com/oauth2.0/token';
const NAVER_PROFILE_URL = 'https://openapi.naver.com/v1/nid/me';

// 네이버가 10초 안에 대답하지 않으면 요청을 끊어요(무한 대기 방지)
const NAVER_REQUEST_TIMEOUT_MS = 10_000;

//네이버가 보내는 응답을 검사할 zod 스키마 두 개
//   - 토큰 응답:  { access_token: 비어 있지 않은 문자열 }
//   - 프로필 응답: { response: { id: 비어 있지 않은 문자열 } }
const accessTokenResponseSchema = z.object({
  access_token: z.string().min(1),
});

// 네이버 프로필 응답은 { resultcode, message, response: { id, ... } } 모양이라 id가 response 안에 있어요.
// ⚠️ 이 모양은 제가 아는 형태예요. 개발자센터 문서(회원 프로필 조회)로 꼭 확인해 주세요.
const naverProfileSchema = z.object({
  response: z.object({
    id: z.string().min(1),
  }),
});
//   ※ 필요한 값만 꺼내요. 이름·이메일 같은 다른 필드는 스키마에 넣지 않아요(받지 않는다는 뜻).
//   ※ 서버의 zod는 "외부 응답 검증" 용도로 쓸 수 있어요(정책 00 §9).

function errorResponse() {
  return new UnauthorizedException('로그인에 실패했어요. 다시 시도해 주세요.');
}
// 이 파일에서 나가는 오류 — 어떤 실패든 하나로 통일해요(원인을 사용자에게 알려 주지 않아요).

@Injectable()
export class NaverClient {
  //생성자에서 환경변수 3개를 읽기
  //   NAVER_CLIENT_ID · NAVER_CLIENT_SECRET · NAVER_REDIRECT_URI
  //   ※ readonly #이름 으로 클래스 밖에서 못 보게 해요. Secret은 로그에 절대 찍지 않아요.
  readonly #clientId;
  readonly #clientSecret;
  readonly #redirectUri;
  constructor(config: ConfigService<Env, true>) {
    this.#clientId = config.get('NAVER_CLIENT_ID', { infer: true });
    this.#clientSecret = config.get('NAVER_CLIENT_SECRET', { infer: true });
    this.#redirectUri = config.get('NAVER_REDIRECT_URI', { infer: true });
  }

  //네이버 로그인 화면으로 보낼 주소를 만들어요.
  //※ state·codeChallenge는 만드는 쪽(다음 단계 서비스)이 넘겨줘요. 여기서는 받아서 붙이기만 해요.
  buildAuthorizeUrl({ state, codeChallenge }: { state: string; codeChallenge: string }): string {
    // URLSearchParams: 값을 주소에 넣을 수 있는 모양으로 바꿔 줘요(특수문자·한글이 안전하게 인코딩돼요).
    const params = new URLSearchParams({
      response_type: 'code', // "인가 코드(code)를 달라"는 고정 문구
      client_id: this.#clientId, // 우리 앱이 누구인지
      redirect_uri: this.#redirectUri, // 로그인 후 돌아올 주소(콘솔에 등록한 값과 같아야 해요)
      state, // 위조·재사용 막는 서명 값(돌아올 때 같은 값인지 서버가 검사)
      code_challenge: codeChallenge, // code_verifier를 해시한 값(PKCE)
      code_challenge_method: 'S256', // challenge를 만든 방식. 네이버는 S256만 지원해요
    });

    return `${NAVER_AUTHORIZE_URL}?${params.toString()}`;
  }

  // 돌아온 code로 네이버에 물어 고유 ID를 알아내요.
  //   ① 토큰 요청(POST, application/x-www-form-urlencoded)
  //      grant_type=authorization_code · client_id · client_secret · code · state · code_verifier
  async fetchSocialId({
    code,
    state,
    codeVerifier,
  }: {
    code: string;
    state: string;
    codeVerifier: string;
  }): Promise<string> {
    // ① 토큰 요청: 돌아온 code를 네이버의 access_token으로 바꿔요
    const tokenJson = await this.#requestJson(NAVER_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', // 1. "code를 토큰으로 바꿔 달라"는 고정 문구
        client_id: this.#clientId, //2. 환경변수
        client_secret: this.#clientSecret, // 2. 환경변수
        code, //3. 네이버가 콜백하면서 url에 붙여 우리한데 보내줌
        state, //4. 로그인 할 때 우리가 만들고 네이버에 보냈다가, 콜백으로 돌려받음
        code_verifier: codeVerifier, // 4. 로그인 할 때 우리가 만들고 브라우저에 HttpOnly에 보관, 네이버에는 code_challenge로 해시한 값을 보냄 그리고 콜백으로 돌려받음
      }),
    });
    const token = accessTokenResponseSchema.safeParse(tokenJson);
    if (!token.success) throw errorResponse();

    // ② 프로필 요청: access_token으로 이 사람의 고유 ID를 물어요 (GET은 method를 안 적어도 돼요)
    const profileJson = await this.#requestJson(NAVER_PROFILE_URL, {
      headers: { Authorization: `Bearer ${token.data.access_token}` },
    });
    const profile = naverProfileSchema.safeParse(profileJson);
    if (!profile.success) throw errorResponse();

    // ③ 고유 ID만 돌려줘요(이 값이 users.social_id가 돼요)
    return profile.data.response.id;
  }

  // 네이버에 요청을 보내고 JSON 본문을 돌려주는 공통 함수예요. ①②가 똑같이 쓰려고 하나로 뺐어요.
  // 어떤 이유로 실패하든 오류는 errorResponse() 하나로 통일해요(원인은 사용자에게 알리지 않아요).
  // 토큰·Secret·code_verifier는 로그와 오류 메시지에 넣지 않아요.
  async #requestJson(url: string, options: RequestInit): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(url, {
        ...options,
        // 네이버가 대답이 없을 때 무한정 기다리지 않도록 10초 뒤 요청을 끊어요
        signal: AbortSignal.timeout(NAVER_REQUEST_TIMEOUT_MS),
      });
    } catch {
      // 네트워크 오류 · 시간 초과
      throw errorResponse();
    }

    // 네이버가 4xx · 5xx로 응답한 경우
    if (!response.ok) throw errorResponse();

    try {
      return (await response.json()) as unknown;
    } catch {
      // JSON이 아닌 응답
      throw errorResponse();
    }
  }
}
