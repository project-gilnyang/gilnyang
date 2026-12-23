// ══════════════════════════════════════════════════════════════
// 👤 담당: C — HTTP 진입점
// 📍 이 파일: apps/server/src/map/map.controller.ts
// 🔨 상태: 구현(2026-12-21) — GET /map/pins, GET /map/cats. 단위 테스트 통과 · 실 DB curl 확인(2026-12-21). 20마리 초과 · isRare · TNR 데이터는 미확인.
// 🔗 협력 및 연결 — map.module.ts, map.service.ts.
// 📚 근거 — 03 §8.1. (/map/cats는 정책 03 미반영, B와 합의)
//
// DTO 검증, Swagger, 가드 적용. 서비스 호출만; DB 직접 접근 금지.
// 고양이 핀 최대 300 + truncated; B publicFilter 사용. 밥자리 핀은 nearby API만.
// // GET /api/v1/map/cats | 가드 M, oA | 하단 목록 시트용 고양이 요약 (화면 중심 거리순, 최대 20마리). 쿼리는 map/pins와 같다.
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SpotCoreService.canView(user, spot)` | 밥자리 열람 가능? (3km · 숨김 · 삭제 · 작성자 `ACTIVE`, 작성자 예외) | 없음 | D SOS
// `SpotService.findVisibleNear(user, bounds)` | 지도용 밥자리 목록 | 없음 | `GET /feeding-spots/nearby`
// `SpotService.setHidden(tx, spotId, hidden, adminId)` | 밥자리 운영자 숨김 | 없음 | C `A6`
// `SpotService.softDeleteAllByAuthor(tx, userId)` | 탈퇴자 밥자리 모두 삭제 (+ D 함수로 SOS 마감 · 오늘 기록 정리) | 없음 (SOS 알림은 D 함수) | A 탈퇴
// `SpotCoreService.changeFeedCount(tx, spotId, ±1)` | 누적 급식 수 (0 미만 방지) | 없음 | D 급식 기록 · SOS 완료 · 완료 취소
// `NeighborhoodService.setInitial(tx, userId, regions)` | 동네 1~2곳 + 14일 제한 | 없음 | D 승급 A · D `approve`
// `NeighborhoodService.findGuardianIdsWithin(lat, lng, km = 3, { excludeUserId })` | 반경 안 `ACTIVE` 수호집사 ID (PostGIS) | 없음 | B 응급 제보, D SOS
// `NeighborhoodService.removeAllByUser(tx, userId)` | 탈퇴자의 활동 동네 삭제 | 없음 | A 탈퇴

import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { OptionalAuthGuard } from '../common/guards/optional-auth.guard.js';
import { GetMapPinsQueryDto, GetMapPinsResponseDto } from './dto/get-map-pins.dto.js';
import { MapService } from './map.service.js';
import { GetMapCatsResponseDto } from './dto/get-map-cats.dto.js';

@ApiTags('Map')
@Controller('map')
export class MapController {
  constructor(private readonly mapService: MapService) {}

  @Get('pins')
  @UseGuards(MaintenanceGuard, OptionalAuthGuard)
  @ApiOperation({ summary: '지도 고양이 핀 조회 (비로그인 허용, 최대 300 + truncated)' })
  @ApiOkResponse({ type: GetMapPinsResponseDto })
  async getPins(
    @ReqUser() user: RequestUser | undefined,
    @Query() query: GetMapPinsQueryDto,
  ): Promise<GetMapPinsResponseDto> {
    return this.mapService.getPins(user, query);
  }

  @Get('cats')
  @UseGuards(MaintenanceGuard, OptionalAuthGuard)
  @ApiOperation({
    summary: '지도 하단 목록 시트용 고양이 요약 (화면 중심에서 가까운 순, 최대 20마리)',
  })
  @ApiOkResponse({ type: GetMapCatsResponseDto })
  async getCats(
    @ReqUser() user: RequestUser | undefined,
    @Query() query: GetMapPinsQueryDto,
  ): Promise<GetMapCatsResponseDto> {
    return this.mapService.getCats(user, query);
  }
}
