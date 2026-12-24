// ══════════════════════════════════════════════════════════════
// 👤 담당: C — HTTP 진입점
// 📍 이 파일: apps/server/src/neighborhoods/neighborhoods.controller.ts
// 🔨 상태: 동네 검색(2026-12-23) · 내 활동 동네 API 3개(2026-12-24) 구현.
// 🔗 협력 및 연결 — neighborhoods.module.ts가 등록, neighborhood-search.service.ts · my-neighborhoods.service.ts 호출, dto/ 사용.
// 📚 근거 — 00 공통, 03 §6.12, 06 API.
//    관련 정책 절: 6.12 동네 검색 `NeighborhoodSearch` (1~3주차에 먼저 — D가 기다림)
//    동네 기준은 법정동 (2026-12-23 사용자 결정, 정책 03·06·ERD 반영)
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 동네 1~2곳, 변경 14일 제한, 중심 반경 3km; PostGIS 사용.
// GET /api/v1/neighborhoods/search | 가드 M, A, S | 법정동 검색 (위저드 · 마이 공용)
// GET /api/v1/me/neighborhoods | 가드 M, A, G, S | 활동 동네
// POST /api/v1/me/neighborhoods | 가드 M, A, G, S | 동네 2 추가 (+14일)
// PATCH /api/v1/me/neighborhoods/:slot | 가드 M, A, G, S | 동네 바꾸기 (14일 안이면 `400`)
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
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { GuardianGuard } from '../common/guards/guardian.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import {
  GetNeighborhoodsSearchQueryDto,
  GetNeighborhoodsSearchResponseDto,
} from './dto/get-neighborhoods-search.dto.js';
import { MeNeighborhoodsResponseDto } from './dto/get-me-neighborhoods.dto.js';
import { PatchMeNeighborhoodsSlotDto } from './dto/patch-me-neighborhoods-slot.dto.js';
import { PostMeNeighborhoodsDto } from './dto/post-me-neighborhoods.dto.js';
import { MyNeighborhoodsService } from './my-neighborhoods.service.js';
import { NeighborhoodSearchService } from './neighborhood-search.service.js';

@ApiTags('Neighborhoods')
@Controller('neighborhoods')
export class NeighborhoodsController {
  constructor(private readonly searchService: NeighborhoodSearchService) {}

  @Get('search')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiCookieAuth('user-cookie')
  @ApiOperation({ summary: '동네 검색 (법정동)' })
  @ApiOkResponse({ type: GetNeighborhoodsSearchResponseDto })
  async search(
    @Query() query: GetNeighborhoodsSearchQueryDto,
  ): Promise<GetNeighborhoodsSearchResponseDto> {
    return { regions: await this.searchService.search(query.q) };
  }
}

@ApiTags('Neighborhoods')
@Controller('me/neighborhoods')
export class MeNeighborhoodsController {
  constructor(private readonly service: MyNeighborhoodsService) {}

  @Get()
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth('user-cookie')
  @ApiOperation({ summary: '내 활동 동네' })
  @ApiOkResponse({ type: MeNeighborhoodsResponseDto })
  list(@ReqUser() user: RequestUser): Promise<MeNeighborhoodsResponseDto> {
    return this.service.list(user.id);
  }

  @Post()
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth('user-cookie')
  @ApiOperation({ summary: '동네 2 추가 (14일 잠금)' })
  @ApiCreatedResponse({ type: MeNeighborhoodsResponseDto })
  add(
    @ReqUser() user: RequestUser,
    @Body() dto: PostMeNeighborhoodsDto,
  ): Promise<MeNeighborhoodsResponseDto> {
    return this.service.add(user.id, dto);
  }

  @Patch(':slot')
  @UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
  @ApiCookieAuth('user-cookie')
  @ApiOperation({ summary: '동네 바꾸기 (14일 안이면 400)' })
  @ApiOkResponse({ type: MeNeighborhoodsResponseDto })
  change(
    @ReqUser() user: RequestUser,
    @Param('slot', ParseIntPipe) slot: number,
    @Body() dto: PatchMeNeighborhoodsSlotDto,
  ): Promise<MeNeighborhoodsResponseDto> {
    return this.service.change(user.id, slot, dto);
  }
}
