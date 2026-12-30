// 👤 담당: E — 사용자 공지 (05 §6.5, 06 §2.5)
import { Controller, Get, Header, Param, Query, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { USER_COOKIE_AUTH } from '../common/swagger/swagger.js';
import { GetNoticeResponseDto } from './dto/get-notices-id.dto.js';
import { GetNoticesQueryDto, GetNoticesResponseDto } from './dto/get-notices.dto.js';
import { parseNoticeId } from './notice-id.js';
import { NoticeService } from './notices.service.js';

@ApiTags('Notices')
@ApiCookieAuth(USER_COOKIE_AUTH)
@UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
@Controller('notices')
export class NoticesController {
  constructor(private readonly notices: NoticeService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '공지 목록 (최신순)' })
  @ApiOkResponse({ type: GetNoticesResponseDto })
  list(@ReqUser() user: RequestUser, @Query() query: GetNoticesQueryDto) {
    return this.notices.list(user.id, query);
  }

  @Get(':id')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '공지 상세 조회 및 첫 읽음 기록' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: GetNoticeResponseDto })
  detail(@ReqUser() user: RequestUser, @Param('id') id: string) {
    return this.notices.detail(user.id, parseNoticeId(id));
  }
}
