// 👤 담당: E — A4 (06 §3). 어드민 쿠키로 확인한 운영자만 작성할 수 있어요.
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { ADMIN_COOKIE_AUTH } from '../../common/swagger/swagger.js';
import { parseNoticeId } from '../../notices/notice-id.js';
import { GetAdminNoticeResponseDto } from './dto/get-notices-id.dto.js';
import { GetAdminNoticesQueryDto, GetAdminNoticesResponseDto } from './dto/get-notices.dto.js';
import { PatchNoticeDto } from './dto/patch-notices-id.dto.js';
import { NoticeIdResponseDto, PostNoticeDto } from './dto/post-notices.dto.js';
import { AdminNoticesService } from './notices.service.js';

@ApiTags('Notices')
@ApiCookieAuth(ADMIN_COOKIE_AUTH)
@UseGuards(AdminAuthGuard)
@Controller('notices')
export class AdminNoticesController {
  constructor(private readonly notices: AdminNoticesService) {}

  @Get()
  @ApiOperation({ summary: '공지 목록 (최신순, 페이지당 20건)' })
  @ApiOkResponse({ type: GetAdminNoticesResponseDto })
  list(@Query() query: GetAdminNoticesQueryDto) {
    return this.notices.list(query.page);
  }

  @Get(':id')
  @ApiOperation({ summary: '공지 상세 조회' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: GetAdminNoticeResponseDto })
  detail(@Param('id') id: string) {
    return this.notices.detail(parseNoticeId(id));
  }

  @Post()
  @ApiOperation({ summary: '공지 등록 및 즉시 게시' })
  @ApiCreatedResponse({ type: NoticeIdResponseDto })
  create(@Req() request: AuthRequest, @Body() body: PostNoticeDto) {
    if (!request.admin) throw new UnauthorizedException();
    return this.notices.create(request.admin.id, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: '공지 수정 (게시일 유지, 재알림 없음)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: NoticeIdResponseDto })
  update(@Param('id') id: string, @Body() body: PatchNoticeDto) {
    return this.notices.update(parseNoticeId(id), body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '공지 삭제 (소프트 삭제)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiNoContentResponse()
  remove(@Param('id') id: string) {
    return this.notices.remove(parseNoticeId(id));
  }
}
