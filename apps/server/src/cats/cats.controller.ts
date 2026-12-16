// ══════════════════════════════════════════════════════════════
// 👤 담당: B — HTTP 진입점 (도감 발급 · 수정 · 상세 · 삭제 · 안부)
// 📍 이 파일: apps/server/src/cats/cats.controller.ts
// 🔨 상태: Level 2 스텁 — A 가드(M, A, S, oA) 및 ReqUser 데코레이터 연결 필요.
// 🔗 협력 및 연결 — cats.module.ts, cats.service.ts, care.service.ts.
// 📚 근거 — 02 §6.7~6.11·§8, 06 §1.6·§2.1.
// ══════════════════════════════════════════════════════════════

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CareService } from './care.service.js';
import { CatsService } from './cats.service.js';
import { DeleteCatsCatIdCareResponseDto } from './dto/delete-cats-catid-care.dto.js';
import { DeleteCatsCatIdResponseDto } from './dto/delete-cats-catid.dto.js';
import { GetCatsCaredQueryDto, GetCatsCaredResponseDto } from './dto/get-cats-cared.dto.js';
import { GetCatsCatIdResponseDto } from './dto/get-cats-catid.dto.js';
import { PatchCatsCatIdDto, PatchCatsCatIdResponseDto } from './dto/patch-cats-catid.dto.js';
import { PostCatsCatIdCareResponseDto } from './dto/post-cats-catid-care.dto.js';
import { PostCatsDto, PostCatsResponseDto } from './dto/post-cats.dto.js';

@ApiTags('Cats')
@Controller('cats')
export class CatsController {
  constructor(
    private readonly catsService: CatsService,
    private readonly careService: CareService,
  ) {}

  @Post()
  // TODO(A): @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '도감 카드 발급 (분석 작업 1회 소비)' })
  @ApiOkResponse({ type: PostCatsResponseDto })
  async createCat(@Body() dto: PostCatsDto): Promise<PostCatsResponseDto> {
    // TODO(A): @ReqUser() 연동
    const userId = 0;
    return this.catsService.createCat(userId, dto);
  }

  /**
   * ⚠️ 라우트 등록 순서 주의 (02 §8, 06 §1.6):
   * 정적 경로 `GET /cats/cared`를 동적 경로 `GET /cats/:catId`보다 먼저 등록해야 한다.
   */
  @Get('cared')
  // TODO(A): @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '안부 탭 목록 조회' })
  @ApiOkResponse({ type: GetCatsCaredResponseDto })
  async getCaredCats(@Query() query: GetCatsCaredQueryDto): Promise<GetCatsCaredResponseDto> {
    // TODO(A): @ReqUser() 연동
    const userId = 0;
    return this.catsService.getCaredCats(userId, query);
  }

  @Get(':catId')
  // TODO(A): @UseGuards(MaintenanceGuard, OptionalAuthGuard)
  @ApiOperation({ summary: '고양이 상세 조회 (비로그인 허용)' })
  @ApiOkResponse({ type: GetCatsCatIdResponseDto })
  async getCatDetail(
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<GetCatsCatIdResponseDto> {
    // TODO(A): @ReqUser({ optional: true }) 연동
    const viewerUserId: number | null = null;
    return this.catsService.getCatDetail(viewerUserId, catId);
  }

  @Patch(':catId')
  // TODO(A): @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '내 도감 카드 수정 (사진·응급·레어 제외)' })
  @ApiOkResponse({ type: PatchCatsCatIdResponseDto })
  async updateCat(
    @Param('catId', ParseIntPipe) catId: number,
    @Body() dto: PatchCatsCatIdDto,
  ): Promise<PatchCatsCatIdResponseDto> {
    // TODO(A): @ReqUser() 연동
    const userId = 0;
    return this.catsService.updateCat(userId, catId, dto);
  }

  @Delete(':catId')
  // TODO(A): @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '내 도감 카드 소프트 삭제' })
  @ApiOkResponse({ type: DeleteCatsCatIdResponseDto })
  async deleteCat(
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<DeleteCatsCatIdResponseDto> {
    // TODO(A): @ReqUser() 연동
    const userId = 0;
    return this.catsService.deleteCat(userId, catId);
  }

  @Post(':catId/care')
  // TODO(A): @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '안부 챙기기 등록 (+1)' })
  @ApiOkResponse({ type: PostCatsCatIdCareResponseDto })
  async addCare(
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<PostCatsCatIdCareResponseDto> {
    // TODO(A): @ReqUser() 연동
    const userId = 0;
    return this.careService.addCare(userId, catId);
  }

  @Delete(':catId/care')
  // TODO(A): @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '안부 챙기기 해제 (-1)' })
  @ApiOkResponse({ type: DeleteCatsCatIdCareResponseDto })
  async removeCare(
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<DeleteCatsCatIdCareResponseDto> {
    // TODO(A): @ReqUser() 연동
    const userId = 0;
    return this.careService.removeCare(userId, catId);
  }
}
