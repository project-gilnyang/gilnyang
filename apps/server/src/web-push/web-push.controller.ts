// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/web-push/web-push.controller.ts
// 🔨 상태: 구현(2026-12-30)
// 🔗 협력 및 연결 — web-push.module.ts, web-push.repository.ts, web-push.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// endpoint UPSERT; 로그아웃 시 해당 브라우저 구독 삭제.
// POST /api/v1/me/push-subscriptions | 가드 M, A, S | 웹 푸시 구독 (`endpoint` UPSERT)
// DELETE /api/v1/me/push-subscriptions | 가드 M, A | 구독 삭제
// PATCH /api/v1/me/push-setting | 가드 M, A, S | 알림 받기 켜기 · 끄기
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

// TODO 0: 아래 import는 다 쓰이게 돼요. 안 쓰는 줄(GetMeResponseDto 등)은 지우고, 필요한 데코레이터가 빠졌으면 여기에 더해요.
import { Body, Controller, Delete, HttpCode, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type RequestUser, ReqUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { USER_COOKIE_AUTH } from '../common/swagger/swagger.js';
import { DeleteMePushRequest } from './dto/delete-me-push-subscriptions.dto.js';
import { PatchMePushRequest } from './dto/patch-me-push-setting.dto.js';
import { PostMePushRequest } from './dto/post-me-push-subscriptions.dto.js';
import { WebPushService } from './web-push.service.js';

// 🧭 컨트롤러가 하는 일: 주소와 가드를 정하고, 요청에서 userId·body를 꺼내 service에 넘기기만 해요(DB 접근 금지).
//    세 API 모두 성공하면 204(본문 없음)예요. 반환값이 없으니 service 호출 앞에 await만 붙여요.
//
//    가드 규칙 (정책 06 #10~12)
//      POST   /me/push-subscriptions → M, A, S  = MaintenanceGuard, AuthGuard, SuspendedUserGuard
//      PATCH  /me/push-setting       → M, A, S  = MaintenanceGuard, AuthGuard, SuspendedUserGuard
//      DELETE /me/push-subscriptions → M, A     = MaintenanceGuard, AuthGuard   ← 정지 사용자도 구독을 지울 수 있어야 해서 S는 빼요
//    @UseGuards(...)는 괄호 안에 적은 순서대로 실행돼요(점검 → 로그인 → 정지).

@ApiTags('webpush')
@Controller('me')
export class WebPushController {
  constructor(private readonly webpushService: WebPushService) {}

  // ── POST /me/push-subscriptions : 구독 저장 + 알림 받기 켜기 ──
  @Post('push-subscriptions')
  @HttpCode(204) //성공 응답 코드를 204로
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH) //Swagger에 "쿠키 로그인 필요" 표시
  @ApiOperation({ summary: '웹 푸시 구독 저장 + 알림 받기 켜기' })
  @ApiNoContentResponse({ description: '저장 성공. 본문 없음' }) //응답 형식이 없고 dto가 따로 없을떄
  async subscribe(@ReqUser() user: RequestUser, @Body() dto: PostMePushRequest): Promise<void> {
    await this.webpushService.subscribe(user.id, dto);
  }

  // ── DELETE /me/push-subscriptions : 이 브라우저 구독 삭제 ──
  @Delete('push-subscriptions')
  @HttpCode(204) //성공 응답 코드를 204로
  @UseGuards(MaintenanceGuard, AuthGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH) //Swagger에 "쿠키 로그인 필요" 표시
  @ApiOperation({ summary: '웹 푸시 구독 삭제(이 브라우저)' })
  @ApiNoContentResponse({ description: '삭제 성공. 본문 없음' })
  async unsubscribe(@ReqUser() user: RequestUser, @Body() dto: DeleteMePushRequest): Promise<void> {
    await this.webpushService.unsubscribe(user.id, dto);
  }

  // ── PATCH /me/push-setting : 알림 받기 켜기·끄기 ──
  @Patch('push-setting')
  @HttpCode(204)
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH) //Swagger에 "쿠키 로그인 필요" 표시
  @ApiOperation({ summary: '알림 받기 켜기·끄기' })
  @ApiNoContentResponse({ description: '변경 성공. 본문 없음' })
  async setPushSetting(
    @ReqUser() user: RequestUser,
    @Body() dto: PatchMePushRequest,
  ): Promise<void> {
    await this.webpushService.setEnabled(user.id, dto.enabled);
  }
}
