// ══════════════════════════════════════════════════════════════
// 👤 담당: C — HTTP 진입점
// 📍 이 파일: apps/server/src/admin/contents/contents.controller.ts
// 🔨 상태: 구현(2026-12-29) — 목록 · 상세 · 숨김 · 해제
// 🔗 협력 및 연결 — contents.module.ts, contents.service.ts
// 📚 근거 — 03 §7 · §8.2, 06 API
// ══════════════════════════════════════════════════════════════
// 어드민 담당 화면: A6 — 콘텐츠 관리. 주소 앞부분 `/api/admin/v1`은 app.module의 RouterModule이 붙여요.
// GET /api/admin/v1/contents/:type | 가드 Adm | 콘텐츠 목록 (`cats` · `feeding-spots`, `전체 N건`)
// GET /api/admin/v1/contents/:type/:id | 가드 Adm | 상세 (`A6-3` 주소 · 지도 바로 표시)
// POST /api/admin/v1/contents/:type/:id/hide | 가드 Adm | 숨김 (B · C `setHidden` · 밥자리면 D `closeActiveBySpot` · 작성자 알림)
// POST /api/admin/v1/contents/:type/:id/unhide | 가드 Adm | 숨김 해제 (모달 없음)
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { ADMIN_COOKIE_AUTH } from '../../common/swagger/swagger.js';
import { CONTENT_TYPES, parseContentId, parseContentType } from './content-params.js';
import { AdminContentsService } from './contents.service.js';
import { GetAdminContentResponseDto } from './dto/get-contents-type-id.dto.js';
import {
  GetAdminContentsQueryDto,
  GetAdminContentsResponseDto,
} from './dto/get-contents-type.dto.js';

@ApiTags('Contents')
@ApiCookieAuth(ADMIN_COOKIE_AUTH)
@UseGuards(AdminAuthGuard)
@Controller('contents')
export class AdminContentsController {
  constructor(private readonly contents: AdminContentsService) {}

  @Get(':type')
  @ApiOperation({ summary: '콘텐츠 목록 (상태 필터, 검색, 최근 등록순, 페이지당 20건)' })
  @ApiParam({ name: 'type', enum: CONTENT_TYPES })
  @ApiOkResponse({ type: GetAdminContentsResponseDto })
  list(@Param('type') type: string, @Query() query: GetAdminContentsQueryDto) {
    return this.contents.list(parseContentType(type), query);
  }

  @Get(':type/:id')
  @ApiOperation({ summary: '콘텐츠 상세 (밥자리는 상세 주소 · 좌표 · 사진 포함)' })
  @ApiParam({ name: 'type', enum: CONTENT_TYPES })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: GetAdminContentResponseDto })
  detail(@Param('type') type: string, @Param('id') id: string) {
    return this.contents.detail(parseContentType(type), parseContentId(id));
  }

  @Post(':type/:id/hide')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '숨김 (밥자리면 진행 중 SOS 마감, 작성자 알림)' })
  @ApiParam({ name: 'type', enum: CONTENT_TYPES })
  @ApiParam({ name: 'id', type: Number })
  @ApiNoContentResponse({ description: '성공 시 본문 없음' })
  hide(@Param('type') type: string, @Param('id') id: string, @Req() request: AuthRequest) {
    return this.contents.hide(parseContentType(type), parseContentId(id), request.admin!.id);
  }

  @Post(':type/:id/unhide')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '숨김 해제 (작성자 알림, 마감된 SOS는 되돌리지 않음)' })
  @ApiParam({ name: 'type', enum: CONTENT_TYPES })
  @ApiParam({ name: 'id', type: Number })
  @ApiNoContentResponse({ description: '성공 시 본문 없음' })
  unhide(@Param('type') type: string, @Param('id') id: string, @Req() request: AuthRequest) {
    return this.contents.unhide(parseContentType(type), parseContentId(id), request.admin!.id);
  }
}
