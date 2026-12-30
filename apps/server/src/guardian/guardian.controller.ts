// ══════════════════════════════════════════════════════════════
// 👤 담당: D — HTTP 진입점
// 📍 이 파일: apps/server/src/guardian/guardian.controller.ts
// 🔨 상태: 구현(2026-12-23) — 승급 API 4개. `invite-codes/check`는 Figma `인증하기` 단계용(04 §8.3 16번 · 06, 2026-12-24 정책 반영 확인).
// 🔗 협력 및 연결 — guardian.module.ts, guardian.repository.ts, guardian.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.17 승급 심사 처리 — `GuardianApplicationService.approve` · `reject` (✅ 2026.12.04)
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 승급 A는 E consume → A promote → C setInitial; 승급 B 승인/반려 처리 주인은 D.
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S | 초대 코드 즉시 승급 (E `consume` → A `promote` → C `setInitial`)
// POST /api/v1/guardian/invite-codes/check | 가드 M, A, S | 코드 확인만 (E `check`, 2026-12-23 추가)
// GET /api/v1/guardian/applications/me | 가드 M, A | 내 심사 중 신청
// POST /api/v1/guardian/applications | 가드 M, A, S | 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
// `GuardianApplicationService.removeAllByUser(tx, userId)` | 탈퇴자의 승급 B 신청 · 증빙 사진 · 희망 동네 삭제, 사진 파일은 커밋 후 S3 삭제 | 없음 | A 탈퇴

import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import {
  GetGuardianApplicationsMeResponseDto,
  GuardianApplicationDto,
} from './dto/get-guardian-applications-me.dto.js';
import { PostGuardianApplicationsDto } from './dto/post-guardian-applications.dto.js';
import {
  PostGuardianInviteCodesCheckDto,
  PostGuardianInviteCodesCheckResponseDto,
} from './dto/post-guardian-invite-codes-check.dto.js';
import { PostGuardianPromoteByCodeDto } from './dto/post-guardian-promote-by-code.dto.js';
import { GuardianApplicationService } from './guardian.service.js';

@ApiTags('Guardian')
@Controller('guardian')
export class GuardianController {
  constructor(private readonly guardianApplicationService: GuardianApplicationService) {}

  @Post('invite-codes/check')
  @HttpCode(200) // 아무것도 만들지 않는 확인이라 200
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({
    summary: '초대 코드 확인 (코드를 쓰지 않음, 발급자 닉네임). 틀리면 400, 이미 수호집사면 409',
  })
  @ApiOkResponse({ type: PostGuardianInviteCodesCheckResponseDto })
  async checkInviteCode(
    @ReqUser() user: RequestUser,
    @Body() dto: PostGuardianInviteCodesCheckDto,
  ): Promise<PostGuardianInviteCodesCheckResponseDto> {
    return this.guardianApplicationService.checkInviteCode(user, dto.code);
  }

  @Post('promote-by-code')
  @HttpCode(204)
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({
    summary:
      '초대 코드로 즉시 승급 + 활동 동네 (틀리면 400 INVALID_INVITE_CODE, 이미 수호집사면 409)',
  })
  @ApiNoContentResponse()
  async promoteByCode(
    @ReqUser() user: RequestUser,
    @Body() dto: PostGuardianPromoteByCodeDto,
  ): Promise<void> {
    await this.guardianApplicationService.promoteByCode(user, dto);
  }

  @Get('applications/me')
  @UseGuards(MaintenanceGuard, AuthGuard)
  @ApiOperation({ summary: '내 심사 중 승급 B 신청 (없으면 application: null)' })
  @ApiOkResponse({ type: GetGuardianApplicationsMeResponseDto })
  async getMyApplication(
    @ReqUser() user: RequestUser,
  ): Promise<GetGuardianApplicationsMeResponseDto> {
    return this.guardianApplicationService.getMyPendingApplication(user.id);
  }

  @Post('applications')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({
    summary:
      '승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2). 심사 중이면 409, 이미 수호집사면 409',
  })
  @ApiCreatedResponse({ type: GuardianApplicationDto })
  async apply(
    @ReqUser() user: RequestUser,
    @Body() dto: PostGuardianApplicationsDto,
  ): Promise<GuardianApplicationDto> {
    return this.guardianApplicationService.apply(user, dto);
  }
}
