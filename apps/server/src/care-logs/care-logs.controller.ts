// ══════════════════════════════════════════════════════════════
// 👤 담당: D — HTTP 진입점
// 📍 이 파일: apps/server/src/care-logs/care-logs.controller.ts
// 🔨 상태: PUT care-memo · POST · DELETE care-log · GET care-logs?date · GET care-logs/calendar 구현(2026-12-18).
// 🔗 협력 및 연결 — care-logs.module.ts, care-logs.repository.ts, care-logs.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 하루 밥자리당 기록 1개; KST DATE; SOS_NEIGHBOR 직접 해제 금지; 메모 0자는 삭제.
// GET /api/v1/care-logs/calendar | 가드 M, A, G, S | 달력 범위 + 주황 점 날짜
// GET /api/v1/care-logs?date= | 가드 M, A, G, S | 그날 밥자리 · 급식 상태 · 메모 · `hasEverCreatedSpot`
// POST /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 기록 (`targetDate` ≠ 오늘이면 `400`)
// DELETE /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 해제 (`SOS_NEIGHBOR`는 불가)
// PUT /api/v1/feeding-spots/:spotId/care-memo | 가드 M, A, G, S | 오늘 메모 저장 · 수정 · 0자 삭제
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
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { GuardianGuard } from '../common/guards/guardian.guard.js';
import { CareLogService } from './care-logs.service.js';
import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import {
  PutFeedingSpotsSpotIdCareMemoDto,
  PutFeedingSpotsSpotIdCareMemoResponseDto,
} from './dto/put-feeding-spots-spotid-care-memo.dto.js';
import {
  CareLogResponseDto,
  PostFeedingSpotsSpotIdCareLogDto,
} from './dto/post-feeding-spots-spotid-care-log.dto.js';
import { DeleteFeedingSpotsSpotIdCareLogQueryDto } from './dto/delete-feeding-spots-spotid-care-log.dto.js';
import { GetCareLogsQueryDto, GetCareLogsResponseDto } from './dto/get-care-logs-date.dto.js';
import { GetCareLogsCalendarResponseDto } from './dto/get-care-logs-calendar.dto.js';

@ApiTags('CareLogs')
@Controller() // 주소가 /care-logs와 /feeding-spots/... 두 갈래라서 비워 두고 메서드마다 끝까지 써요(06 97행)
export class CareLogsController {
  constructor(private readonly careLogService: CareLogService) {}

  @Get('care-logs')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '그날 내 밥자리 목록 · 급식 상태 · 메모 (과거 · 미래 날짜도 조회)' })
  @ApiOkResponse({ type: GetCareLogsResponseDto })
  async getDayLogs(
    @ReqUser() user: RequestUser,
    @Query() query: GetCareLogsQueryDto,
  ): Promise<GetCareLogsResponseDto> {
    return this.careLogService.getDayLogs(user.id, query);
  }

  @Put('feeding-spots/:spotId/care-memo')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '오늘 돌봄 메모 저장 · 수정 (0자면 삭제)' })
  @ApiOkResponse({ type: PutFeedingSpotsSpotIdCareMemoResponseDto })
  async saveMemo(
    @ReqUser() user: RequestUser,
    @Param('spotId', ParseIntPipe) spotId: number,
    @Body() dto: PutFeedingSpotsSpotIdCareMemoDto,
  ): Promise<PutFeedingSpotsSpotIdCareMemoResponseDto> {
    return this.careLogService.saveMemo(user.id, spotId, dto);
  }

  @Post('feeding-spots/:spotId/care-log')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '오늘 급식 기록 (이미 있으면 그 기록을 그대로 돌려줌)' })
  @ApiCreatedResponse({ type: CareLogResponseDto }) // POST는 Nest 기본 상태 코드가 201이에요
  async createLog(
    @ReqUser() user: RequestUser,
    @Param('spotId', ParseIntPipe) spotId: number,
    @Body() dto: PostFeedingSpotsSpotIdCareLogDto,
  ): Promise<CareLogResponseDto> {
    return this.careLogService.createLog(user.id, spotId, dto);
  }

  @Delete('feeding-spots/:spotId/care-log')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({
    summary:
      '오늘 급식 기록 해제 (이웃 기록은 불가, 같은 날 완료된 SOS가 있으면 이웃 기록으로 바뀜)',
  })
  @ApiOkResponse({ type: CareLogResponseDto })
  async deleteLog(
    @ReqUser() user: RequestUser,
    @Param('spotId', ParseIntPipe) spotId: number,
    @Query() query: DeleteFeedingSpotsSpotIdCareLogQueryDto,
  ): Promise<CareLogResponseDto> {
    return this.careLogService.deleteLog(user.id, spotId, query);
  }

  @Get('care-logs/calendar')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '돌봄 달력의 이동 범위 · 주황 점(급식 기록 있는 날) 날짜' })
  @ApiOkResponse({ type: GetCareLogsCalendarResponseDto })
  async getCalendar(@ReqUser() user: RequestUser): Promise<GetCareLogsCalendarResponseDto> {
    return this.careLogService.getCalendar(user.id);
  }
}
