// ══════════════════════════════════════════════════════════════
// 👤 담당: D — HTTP 진입점
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.controller.ts
// 🔨 상태: 구현(2026-12-21) — API 7개. 순서는 정책 04 §8.1(작성 → 상세 → 마감 → 수락 → 포기 → 완료 → 완료 취소).
// 🔗 협력 및 연결 — feeding-sos.module.ts, feeding-sos.repository.ts, feeding-sos.scheduler.ts, feeding-sos.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.11 SOS 상세를 볼 수 있는 사람 (`GET /feeding-sos/:id`)
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 활성 SOS 밥자리당 1개; 원자 수락 및 409; Cron ①② 5분마다; KST 자정 API에서도 검증.
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S | SOS 작성 (밥자리당 활성 1개 · 오늘~다음 주 일요일 · 지난 시간대 `400` · 3km 이웃 알림)
// GET /api/v1/feeding-sos/:sosId | 가드 M, A, G, S | 상세 (`canView` + 수락자 예외, `㊱` · `㊱-1` · `㉟`)
// POST /api/v1/feeding-sos/:sosId/close | 가드 M, A, G, S | 요청자 마감 (`expectedStatus` → `409`)
// POST /api/v1/feeding-sos/:sosId/accept | 가드 M, A, G, S | 수락 (원자 UPDATE, 남이 먼저면 `409` → `㉑`)
// POST /api/v1/feeding-sos/:sosId/give-up | 가드 M, A, G, S | 포기 → `OPEN` (자정 전)
// POST /api/v1/feeding-sos/:sosId/complete | 가드 M, A, G, S | 완료 → 이웃 급식 기록 + C `changeFeedCount` (자정 전)
// POST /api/v1/feeding-sos/:sosId/cancel-complete | 가드 M, A, G, S | 완료 취소 (자정 전 · 새 SOS 있으면 `⑳-2`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
// `GuardianApplicationService.removeAllByUser(tx, userId)` | 탈퇴자의 승급 B 신청 · 증빙 사진 · 희망 동네 삭제, 사진 파일은 커밋 후 S3 삭제 | 없음 | A 탈퇴

import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { GuardianGuard } from '../common/guards/guardian.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { SosDetailResponseDto } from './dto/get-feeding-sos-sosid.dto.js';
import { PostFeedingSosSosIdCloseDto } from './dto/post-feeding-sos-sosid-close.dto.js';
import { PostFeedingSpotsSpotIdSosDto } from './dto/post-feeding-spots-spotid-sos.dto.js';
import { SosService } from './feeding-sos.service.js';

@ApiTags('FeedingSos')
@Controller() // 주소가 /feeding-spots/...와 /feeding-sos/... 두 갈래라 비워 두고 메서드마다 끝까지 써요(06 §2)
export class FeedingSosController {
  constructor(private readonly sosService: SosService) {}

  @Post('feeding-spots/:spotId/sos')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '급식 SOS 작성 (내 밥자리 · 활성 1개 · 오늘~다음 주 일요일)' })
  @ApiCreatedResponse({ type: SosDetailResponseDto }) // 새로 만드는 POST는 Nest 기본 201
  async create(
    @ReqUser() user: RequestUser,
    @Param('spotId', ParseIntPipe) spotId: number,
    @Body() dto: PostFeedingSpotsSpotIdSosDto,
  ): Promise<SosDetailResponseDto> {
    return this.sosService.create(user.id, spotId, dto);
  }

  @Get('feeding-sos/:sosId')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: 'SOS 상세 (볼 수 없으면 404)' })
  @ApiOkResponse({ type: SosDetailResponseDto })
  async getDetail(
    @ReqUser() user: RequestUser,
    @Param('sosId', ParseIntPipe) sosId: number,
  ): Promise<SosDetailResponseDto> {
    return this.sosService.getDetail(user, sosId);
  }

  @Post('feeding-sos/:sosId/close')
  @HttpCode(200) // 상태만 바꾸는 POST라 200
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '요청자 마감 (화면이 알던 상태와 다르면 409)' })
  @ApiOkResponse({ type: SosDetailResponseDto })
  async close(
    @ReqUser() user: RequestUser,
    @Param('sosId', ParseIntPipe) sosId: number,
    @Body() dto: PostFeedingSosSosIdCloseDto,
  ): Promise<SosDetailResponseDto> {
    return this.sosService.close(user.id, sosId, dto.expectedStatus);
  }

  @Post('feeding-sos/:sosId/accept')
  @HttpCode(200)
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '이웃 수락 (다른 이웃이 먼저면 409 ALREADY_ACCEPTED + sos)' })
  @ApiOkResponse({ type: SosDetailResponseDto })
  async accept(
    @ReqUser() user: RequestUser,
    @Param('sosId', ParseIntPipe) sosId: number,
  ): Promise<SosDetailResponseDto> {
    return this.sosService.accept(user, sosId);
  }

  @Post('feeding-sos/:sosId/give-up')
  @HttpCode(200)
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '수락 포기 → 다시 OPEN (대상일 자정 전)' })
  @ApiOkResponse({ type: SosDetailResponseDto })
  async giveUp(
    @ReqUser() user: RequestUser,
    @Param('sosId', ParseIntPipe) sosId: number,
  ): Promise<SosDetailResponseDto> {
    return this.sosService.giveUp(user.id, sosId);
  }

  @Post('feeding-sos/:sosId/complete')
  @HttpCode(200)
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '급식 완료 (대상일 당일만) → 이웃 급식 기록' })
  @ApiOkResponse({ type: SosDetailResponseDto })
  async complete(
    @ReqUser() user: RequestUser,
    @Param('sosId', ParseIntPipe) sosId: number,
  ): Promise<SosDetailResponseDto> {
    return this.sosService.complete(user.id, sosId);
  }

  @Post('feeding-sos/:sosId/cancel-complete')
  @HttpCode(200)
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '완료 취소 → 다시 ACCEPTED (대상일 자정 전 · 새 SOS가 있으면 409)' })
  @ApiOkResponse({ type: SosDetailResponseDto })
  async cancelComplete(
    @ReqUser() user: RequestUser,
    @Param('sosId', ParseIntPipe) sosId: number,
  ): Promise<SosDetailResponseDto> {
    return this.sosService.cancelComplete(user.id, sosId);
  }
}
