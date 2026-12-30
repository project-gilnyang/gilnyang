// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/users/users.controller.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — users.module.ts, users.repository.ts, users.scheduler.ts, users.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 5.2 `users` — 회원
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 탈퇴 익명화 및 14일 재가입 차단; 다른 담당의 삭제 함수 호출. Cron ③은 매일 03:00 KST.
// DELETE /api/v1/users/me | 가드 M, A, S | 탈퇴 (익명화 · 14일 해시 · B · C · D · E 함수 호출)
// GET /api/v1/me | 가드 M, A, S | 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// PATCH /api/v1/me/profile | 가드 M, A, S | 닉네임 2~10자 · 사진. 중복 · 금칙어 → `MY6`
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import { Body, Controller, Get, Header, HttpCode, Patch, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { ProfileService } from './profile.service.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { GetMeResponseDto } from './dto/get-me.dto.js';
import { PatchMeProfileRequestDto } from './dto/patch-me-profile.dto.js';
import { type RequestUser, ReqUser } from '../common/decorators/req-user.decorator.js';

@ApiTags('me')
@Controller('me')
export class UsersController {
  constructor(
    private readonly userService: UsersService,
    private readonly profileService: ProfileService,
  ) {}

  //GET
  @Get()
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  // 내 정보는 바뀌는 값(알림 설정 등)이라 브라우저가 예전 응답을 다시 쓰지 않게 해요(뒤로 가기에서 옛 값이 보이던 문제, 2026-12-30)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '내 정보 + 최근 승급 신청 상태' })
  @ApiOkResponse({ type: GetMeResponseDto })
  async getMe(@ReqUser() user: RequestUser): Promise<GetMeResponseDto> {
    return this.userService.getMe(user.id);
  }

  //PATCH — 프로필(닉네임·사진) 부분 수정. 결과는 GET /me와 같은 모양
  @Patch('profile')
  @HttpCode(200)
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '프로필 수정 (닉네임·사진, 바뀐 것만 보내요)' })
  @ApiOkResponse({ type: GetMeResponseDto })
  @ApiBadRequestResponse({
    description: '입력 오류. 닉네임 중복·금칙어는 code NICKNAME_UNAVAILABLE',
  })
  async updateProfile(
    @ReqUser() user: RequestUser,
    @Body() dto: PatchMeProfileRequestDto,
  ): Promise<GetMeResponseDto> {
    return this.profileService.update(user.id, dto);
  }
}
