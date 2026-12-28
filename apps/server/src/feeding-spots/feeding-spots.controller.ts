// ══════════════════════════════════════════════════════════════
// 👤 담당: C — HTTP 진입점
// 📍 이 파일: apps/server/src/feeding-spots/feeding-spots.controller.ts
// 🔨 상태: 일부 구현(2026-12-22) — GET nearby · 상세(2026-12-24) · 등록 · 삭제 · 수정(2026-12-28).
// 🔗 협력 및 연결 — feeding-spots.module.ts, feeding-spots.service.ts, dto/get-feeding-spots-nearby.dto.ts, A의 가드.
// 📚 근거 — 03 §6.2 · §8.1, 01 §3(가드), 06 API.
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// nearby 먼저 등록. PostGIS 3km 검증; 이웃 응답 주소 제외; 삭제 시 D 함수 호출.
// GET /api/v1/feeding-spots/nearby | 가드 M, A, G, S | 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)
// POST /api/v1/feeding-spots | 가드 M, A, G, S | 등록 (사진 1~3 · 별칭 ≤20 · 메모 ≤200 · 서버 3km 검증)
// GET /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 상세 + `view`(D `getSpotSosView`). 이웃 응답에 `address` 없음
// PATCH /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 수정 (활성 SOS면 위치 변경 `400`)
// DELETE /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 삭제 (쿼리 `expectedSosStatus=NONE\|OPEN\|ACCEPTED` → `409`, D 함수로 SOS 마감 · 오늘 기록 정리)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SpotCoreService.canView(user, spot)` | 밥자리 열람 가능? (3km · 숨김 · 삭제 · 작성자 `ACTIVE`, 작성자 예외) | 없음 | D SOS
// `SpotService.findVisibleNear(user, bounds)` | 지도용 밥자리 목록 | 없음 | `GET /feeding-spots/nearby`
// `SpotService.setHidden(tx, spotId, hidden, adminId)` | 밥자리 운영자 숨김 | 없음 | C `A6`
// `SpotService.softDeleteAllByAuthor(tx, userId)` | 탈퇴자 밥자리 모두 삭제 (+ D 함수로 SOS 마감 · 오늘 기록 정리) | 없음 (SOS 알림은 D 함수) | A 탈퇴
// `SpotCoreService.changeFeedCount(tx, spotId, ±1)` | 누적 급식 수 (0 미만 방지) | 없음 | D 급식 기록 · SOS 완료 · 완료 취소
// `NeighborhoodService.setInitial(tx, userId, regions)` | 동네 1~2곳 + 14일 제한 | 없음 | D 승급 A · D `approve`
// `NeighborhoodService.findGuardianIdsWithin(lat, lng, km = 3, { excludeUserId })` | 반경 안 `ACTIVE` 수호집사 ID (PostGIS) | 없음 | B 응급 제보, D SOS
// `NeighborhoodService.removeAllByUser(tx, userId)` | 탈퇴자의 활동 동네 삭제 | 없음 | A 탈퇴
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { GuardianGuard } from '../common/guards/guardian.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { USER_COOKIE_AUTH } from '../common/swagger/swagger.js';
import {
  GetFeedingSpotsNearbyQueryDto,
  GetFeedingSpotsNearbyResponseDto,
} from './dto/get-feeding-spots-nearby.dto.js';
import { GetFeedingSpotsSpotidResponseDto } from './dto/get-feeding-spots-spotid.dto.js';
import { DeleteFeedingSpotsSpotidQueryDto } from './dto/delete-feeding-spots-spotid.dto.js';
import { PatchFeedingSpotsSpotidDto } from './dto/patch-feeding-spots-spotid.dto.js';
import { PostFeedingSpotsDto, PostFeedingSpotsResponseDto } from './dto/post-feeding-spots.dto.js';
import { SpotService } from './feeding-spots.service.js';
import { SpotCreateService } from './spot-create.service.js';
import { SpotDeleteService } from './spot-delete.service.js';
import { SpotDetailService } from './spot-detail.service.js';
import { SpotUpdateService } from './spot-update.service.js';

@ApiTags('FeedingSpots')
@Controller('feeding-spots')
export class FeedingSpotsController {
  constructor(
    private readonly spotService: SpotService,
    private readonly spotDetailService: SpotDetailService,
    private readonly spotCreateService: SpotCreateService,
    private readonly spotDeleteService: SpotDeleteService,
    private readonly spotUpdateService: SpotUpdateService,
  ) {}

  // ⚠️ nearby는 :spotId 경로보다 먼저 등록해야 한다(03 §8.1).
  @Get('nearby')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH)
  @ApiOperation({
    summary: '지도 밥자리 핀 조회 (수호집사 전용, 내 동네 3km, 최대 300 + truncated)',
  })
  @ApiOkResponse({ type: GetFeedingSpotsNearbyResponseDto })
  async getNearby(
    @ReqUser() user: RequestUser,
    @Query() query: GetFeedingSpotsNearbyQueryDto,
  ): Promise<GetFeedingSpotsNearbyResponseDto> {
    return this.spotService.findVisibleNear(user, query);
  }

  @Post()
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH)
  @ApiOperation({ summary: '밥자리 등록 (수호집사 전용, 내 동네 3km 안, 사진 1~3장)' })
  @ApiCreatedResponse({ type: PostFeedingSpotsResponseDto })
  async create(
    @ReqUser() user: RequestUser,
    @Body() body: PostFeedingSpotsDto,
  ): Promise<PostFeedingSpotsResponseDto> {
    return this.spotCreateService.create(user, body);
  }

  @Get(':spotId')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH)
  @ApiOperation({ summary: '밥자리 상세 (수호집사 전용, 볼 수 없으면 404)' })
  @ApiOkResponse({ type: GetFeedingSpotsSpotidResponseDto })
  async getDetail(
    @ReqUser() user: RequestUser,
    @Param('spotId', ParseIntPipe) spotId: number,
  ): Promise<GetFeedingSpotsSpotidResponseDto> {
    return this.spotDetailService.getDetail(user, spotId);
  }

  @Patch(':spotId')
  @HttpCode(204)
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH)
  @ApiOperation({ summary: '내 밥자리 수정 (진행 중 SOS면 위치 변경 400 SPOT_LOCATION_LOCKED)' })
  @ApiNoContentResponse()
  async update(
    @ReqUser() user: RequestUser,
    @Param('spotId', ParseIntPipe) spotId: number,
    @Body() dto: PatchFeedingSpotsSpotidDto,
  ): Promise<void> {
    await this.spotUpdateService.update(user, spotId, dto);
  }

  @Delete(':spotId')
  @HttpCode(204)
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth(USER_COOKIE_AUTH)
  @ApiOperation({ summary: '내 밥자리 삭제 (SOS 상태가 화면과 다르면 409 STATE_CHANGED)' })
  @ApiNoContentResponse()
  async delete(
    @ReqUser() user: RequestUser,
    @Param('spotId', ParseIntPipe) spotId: number,
    @Query() query: DeleteFeedingSpotsSpotidQueryDto,
  ): Promise<void> {
    await this.spotDeleteService.delete(user, spotId, query.expectedSosStatus);
  }
}
