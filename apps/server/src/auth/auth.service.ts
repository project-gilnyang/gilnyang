// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/auth/auth.service.ts
// 🔨 상태: 구현(refresh·logout 2026-12-21), 로그아웃 때 웹 푸시 구독 삭제 추가(2026-12-30)
// 🔗 협력 및 연결 — auth.controller.ts, auth.module.ts, auth.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 쿠키 httpOnly; access 30분, refresh 14일·최대 90일. 토큰에는 ID만. 우회 로그인은 운영에서 비활성화.
// POST /api/v1/auth/oauth/:provider | 가드 M | 카카오 · 네이버 로그인/가입. 14일 재가입 차단 `⓪-2`, 정지 `403`, 신규 자동 닉네임, `returnTo`(위저드 Step 0만)
// POST /api/v1/auth/refresh | 가드 M | refresh 쿠키 → 서명 · 90일 상한 · `status = ACTIVE` 확인 → 새 쿠키 2개. 정지면 `403 USER_SUSPENDED`(쿠키 유지), 그 밖의 실패 `401` + 쿠키 삭제
// POST /api/v1/auth/logout | 가드 M, A | 쿠키 2개 삭제 + 이 브라우저 웹 푸시 구독 삭제
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import { ForbiddenException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { TokenService } from './token.service.js';
import { CookieService } from './cookie.service.js';
import { AuthRepository } from './auth.repository.js';
import type { Request, Response } from 'express';
import { ERROR_CODE } from '@gilnyang/shared';
import { WebPushService } from '../web-push/web-push.service.js';

@Injectable()
export class AuthService {
  //AuthReposithory에서 꺼낸 유저가 어떤 쿠키를 갖고 있는지, 토큰은 유효한지 검증을 해야된다
  //따라서 외부로 주입받아야 될 것은 TokenService, CookieService, AuthRepository 이다.
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly tokenService: TokenService,
    private readonly cookieService: CookieService,
    private readonly authRepository: AuthRepository,
    private readonly webpushService: WebPushService,
  ) {}

  async refresh(req: Request, res: Response): Promise<void> {
    const token = this.cookieService.getUserRefreshToken(req);
    //토큰이 없다 -> 401 에러
    if (!token) {
      throw this.unauthorizedAndClear(res);
    }

    //서명·만료·90일 상한을 확인, 실패하면 null
    const payload = this.tokenService.verifyUserRefreshToken(token);
    if (!payload) {
      throw this.unauthorizedAndClear(res);
    }

    //사용자가 없거나 탈퇴 -> 401 에러
    const user = await this.authRepository.findUserById(payload.userId);
    if (!user || user.status === 'WITHDRAWN') {
      throw this.unauthorizedAndClear(res);
    }

    //정지 계정 -> 403, 쿠키는 지우지 않아요(정지가 풀릴수도 있으니)
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException({ code: ERROR_CODE.USER_SUSPENDED });
    }

    //ACTIVE: 새 토큰 2개, refreshToken은 처음 로그인 시각(fia)을 그대로 넘겨야 90일 상한이 유지돼요
    const accessToken = this.tokenService.generateUserAccessToken(user.id);
    const refreshToken = this.tokenService.generateUserRefreshToken(user.id, payload.fia);

    this.cookieService.setUserCookies(res, { accessToken, refreshToken });
  }

  //실패 세트(쿠키 없음·위조·만료·90일 초과·없는 사용자·탈퇴): 쿠키 2개 삭제 + 401 에러러
  //삭제 헤더를 res에 먼저 담아 두면 던진 오류의 응답에도 같이 실려 나가요.
  private unauthorizedAndClear(res: Response): UnauthorizedException {
    this.cookieService.clearUserCookies(res);
    return new UnauthorizedException();
  }

  // 로그아웃: 이 브라우저의 웹 푸시 구독(선택 endpoint)을 지우고 쿠키 2개를 삭제해요(정책 01 §6.6·§6.7).
  // 구독 삭제는 부수 작업이라 실패해도 로그아웃은 계속해요(로그만 남기고, endpoint 값은 로그에 쓰지 않아요).
  // 남은 구독은 발송 때 푸시 서버가 410을 주면 지워져요.
  async logout(res: Response, userId: number, endpoint?: string): Promise<void> {
    if (endpoint) {
      try {
        await this.webpushService.unsubscribe(userId, { endpoint });
      } catch {
        this.logger.warn(`웹 푸시 구독 삭제에 실패했어요. 로그아웃은 계속해요.`);
      }
    }
    this.cookieService.clearUserCookies(res);
  }
}
