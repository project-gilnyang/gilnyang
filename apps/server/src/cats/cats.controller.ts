// ══════════════════════════════════════════════════════════════
// 👤 담당: B — HTTP 진입점 (도감 발급 · 수정 · 상세 · 삭제 · 안부)
// 📍 이 파일: apps/server/src/cats/cats.controller.ts
// 🔨 상태: 구현 완료 — 가드(M, A, S, oA) 및 @ReqUser() 연결 완료.
// 🔗 협력 및 연결 — cats.module.ts, cats.service.ts, care.service.ts, common/guards/.
// 📚 근거 — 02 §6.7~6.11·§8, 06 §1.6·§2.1.
// ══════════════════════════════════════════════════════════════

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { OptionalAuthGuard } from '../common/guards/optional-auth.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';

import { CareService } from './care.service.js';
import { CatsService } from './cats.service.js';
import { DeleteCatsCatIdCareResponseDto } from './dto/delete-cats-catid-care.dto.js';
import { DeleteCatsCatIdResponseDto } from './dto/delete-cats-catid.dto.js';
import { GetCatsMineQueryDto, GetCatsMineResponseDto } from './dto/get-cats-mine.dto.js';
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
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '도감 카드 발급 (분석 작업 1회 소비)' })
  @ApiCreatedResponse({ type: PostCatsResponseDto })
  async createCat(
    @ReqUser() user: RequestUser,
    @Body() dto: PostCatsDto,
  ): Promise<PostCatsResponseDto> {
    return this.catsService.createCat(user.id, dto);
  }

  /**
   * ⚠️ 라우트 등록 순서 주의 (02 §8, 06 §1.6):
   * 정적 경로 `GET /cats/mine`를 동적 경로 `GET /cats/:catId`보다 먼저 등록해야 한다.
   */
  @Get('mine')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '안부 탭 목록 조회 (내가 등록한 고양이)' })
  @ApiOkResponse({ type: GetCatsMineResponseDto })
  async getMyCats(
    @ReqUser() user: RequestUser,
    @Query() query: GetCatsMineQueryDto,
  ): Promise<GetCatsMineResponseDto> {
    return this.catsService.getMyCats(user.id, query);
  }

  @Get(':catId')
  @UseGuards(MaintenanceGuard, OptionalAuthGuard)
  @ApiOperation({ summary: '고양이 상세 조회 (비로그인 허용)' })
  @ApiOkResponse({ type: GetCatsCatIdResponseDto })
  async getCatDetail(
    @ReqUser() user: RequestUser | undefined,
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<GetCatsCatIdResponseDto> {
    return this.catsService.getCatDetail(user?.id ?? null, catId);
  }

  @Patch(':catId')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '내 도감 카드 수정 (사진·응급·레어 제외)' })
  @ApiOkResponse({ type: PatchCatsCatIdResponseDto })
  async updateCat(
    @ReqUser() user: RequestUser,
    @Param('catId', ParseIntPipe) catId: number,
    @Body() dto: PatchCatsCatIdDto,
  ): Promise<PatchCatsCatIdResponseDto> {
    return this.catsService.updateCat(user.id, catId, dto);
  }

  @Delete(':catId')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '내 도감 카드 소프트 삭제' })
  @ApiOkResponse({ type: DeleteCatsCatIdResponseDto })
  async deleteCat(
    @ReqUser() user: RequestUser,
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<DeleteCatsCatIdResponseDto> {
    return this.catsService.deleteCat(user.id, catId);
  }

  @Post(':catId/care')
  @HttpCode(200)
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '안부 챙기기 등록 (+1)' })
  @ApiOkResponse({ type: PostCatsCatIdCareResponseDto })
  async addCare(
    @ReqUser() user: RequestUser,
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<PostCatsCatIdCareResponseDto> {
    return this.careService.addCare(user.id, catId);
  }

  @Delete(':catId/care')
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '안부 챙기기 해제 (-1)' })
  @ApiOkResponse({ type: DeleteCatsCatIdCareResponseDto })
  async removeCare(
    @ReqUser() user: RequestUser,
    @Param('catId', ParseIntPipe) catId: number,
  ): Promise<DeleteCatsCatIdCareResponseDto> {
    return this.careService.removeCare(user.id, catId);
  }
}
