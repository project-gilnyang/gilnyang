// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/notifications/notifications.controller.ts
// 🔨 상태: 구현(2026-12-19) — 알림함 API 3개(목록·읽음·빨간 점). 실제 DB 확인 전(미검증).
// 🔗 협력 및 연결 — notifications.module.ts, notifications.repository.ts, notifications.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.5 알림 — `NotificationService` · 알림함 (`MY9`, `MY9-2`, `MY10`) / `NotificationService` (A가 만들어 모두가 호출)
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 알림 저장 및 웹 푸시; 커밋 후 한 번만; 공지는 푸시만 별도 함수.
// GET /api/v1/notifications | 가드 M, A, S | 활동 알림 (커서 무한 스크롤)
// PATCH /api/v1/notifications/:id/read | 가드 M, A, S | 한 건 읽음
// GET /api/v1/notifications/unread-count | 가드 M, A, S | 빨간 점 (활동 + 공지)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import {
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationService } from './notifications.service.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import {
  GetNotificationsQueryDto,
  GetNotificationsResponseDto,
} from './dto/get-notifications.dto.js';
import { type RequestUser, ReqUser } from '../common/decorators/req-user.decorator.js';
import { GetNotificationsUnreadCountResponseDto } from './dto/get-notifications-unread-count.dto.js';
import { PatchNotificationsIdReadResponseDto } from './dto/patch-notifications-id-read.dto.js';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationService: NotificationService) {}

  //GET
  @Get()
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  // 읽음 상태가 바뀌는 목록이라 예전 응답을 다시 쓰지 않게 해요(2026-12-30)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '알림 조회' })
  @ApiOkResponse({ type: GetNotificationsResponseDto })
  async getNotifications(
    @ReqUser() user: RequestUser, //-> 요청에서 user를 꺼내기
    @Query() query: GetNotificationsQueryDto, //-> 요청에 담긴 쿼리 꺼내기
  ): Promise<GetNotificationsResponseDto> {
    return this.notificationService.list(user.id, query); //-> 위에서 꺼낸 user, query를 서비스에 넘기기
  }

  //GET
  @Get('unread-count')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  // 빨간 점 숫자가 뒤로 가기에서 옛 값으로 남지 않게 해요(2026-12-30)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '안 읽은 알림 개수' })
  @ApiOkResponse({ type: GetNotificationsUnreadCountResponseDto })
  async getUnreadCount(
    @ReqUser() user: RequestUser, //-> 요청에서 user를 꺼내기
  ): Promise<GetNotificationsUnreadCountResponseDto> {
    return this.notificationService.getUnreadCount(user.id);
  }

  //PATCH
  @Patch(':id/read')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '알림 읽음 표시 전환' })
  @ApiOkResponse({ type: PatchNotificationsIdReadResponseDto })
  async markRead(
    @ReqUser() user: RequestUser, //-> 요청에서 user를 꺼내기
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PatchNotificationsIdReadResponseDto> {
    return this.notificationService.markRead(user.id, id);
  }
}
