// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/admin/auth/auth.service.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — auth.controller.ts, auth.repository.ts, auth/token.service.ts(어드민 토큰), auth/cookie.service.ts(어드민 쿠키).
// 📚 근거 — 01 §7.1(실패 문구, 8시간 쿠키, refresh 없음, 토큰에는 어드민 id만), 06 §8.2.
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//   login  : 이메일로 운영자를 찾고 비밀번호(bcrypt)를 맞춰 보고, 맞으면 어드민 access 토큰을 쿠키로 내려요.
//   logout : 어드민 쿠키를 지워요(서버에 저장한 로그인 정보가 없어서 쿠키만 지우면 끝이에요).
//   getMe  : 로그인한 운영자의 이메일을 돌려줘요.
//
// 🔒 로그인 실패를 한 가지로 통일하는 이유
//   "이메일이 없음"과 "비밀번호가 틀림"을 같은 401·같은 문구로 돌려줘요. 다르게 알려 주면 공격자가
//   "이 이메일은 운영자가 맞구나"를 알아내는 데 쓸 수 있어요. 응답 시간도 같아야 해서, 이메일이 없을 때도
//   가짜 해시로 비밀번호 비교를 한 번 해요(bcrypt 비교는 느려서 건너뛰면 응답이 눈에 띄게 빨라져요).
import { Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { CookieService } from '../../auth/cookie.service.js';
import { TokenService } from '../../auth/token.service.js';
import { setAccessLogAdminId } from '../admin-access-log/admin-access-log.locals.js';
import { AdminAuthRepository } from './auth.repository.js';
import type { PostAdminLoginDto } from './dto/post-auth-login.dto.js';

/** 시드(scripts/seed.ts)가 비밀번호를 해시할 때 쓴 비용과 같아야 응답 시간이 비슷해요. */
const BCRYPT_ROUNDS = 10;

/** 정책 01 §7.1 실패 문구 */
export const ADMIN_LOGIN_FAILED_MESSAGE = '이메일 또는 비밀번호가 맞지 않아요.';

@Injectable()
export class AdminAuthService {
  /** 이메일이 없을 때 비교할 가짜 해시예요(서버가 시작할 때 한 번만 만들어요). */
  readonly #dummyHash = bcrypt.hashSync(randomUUID(), BCRYPT_ROUNDS);

  constructor(
    private readonly repository: AdminAuthRepository,
    private readonly tokenService: TokenService,
    private readonly cookieService: CookieService,
  ) {}

  async login(dto: PostAdminLoginDto, res: Response): Promise<{ id: number }> {
    const admin = await this.repository.findByEmail(dto.email);

    // 이메일이 없어도 비밀번호 비교를 한 번 해서 걸리는 시간을 똑같이 맞춰요.
    const isPasswordMatched = await bcrypt.compare(
      dto.password,
      admin?.passwordHash ?? this.#dummyHash,
    );
    if (!admin || !isPasswordMatched) {
      throw new UnauthorizedException(ADMIN_LOGIN_FAILED_MESSAGE);
    }

    // 토큰에는 운영자 id만 넣어요. 8시간 뒤 만료되고 갱신은 없어요(다시 로그인).
    const accessToken = this.tokenService.generateAdminAccessToken(admin.id);
    this.cookieService.setAdminCookies(res, { accessToken });
    // 접속기록(D21): 로그인 요청은 가드를 거치지 않아 요청에 운영자 id가 없으므로, 성공한 id를 기록용으로 맡겨 둬요.
    setAccessLogAdminId(res, admin.id);
    return { id: admin.id };
  }

  logout(res: Response): void {
    this.cookieService.clearAdminCookies(res);
  }

  async getMe(adminId: number): Promise<{ email: string }> {
    const admin = await this.repository.findById(adminId);
    // 가드를 통과한 뒤에 운영자가 지워진 아주 드문 경우예요.
    if (!admin) {
      throw new UnauthorizedException();
    }
    return { email: admin.email };
  }
}
