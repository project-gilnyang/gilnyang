// 담당 E · A7 운영자 초대 코드
import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { ErrorResponseDto } from '../../common/swagger/error-response.dto.js';
import { ADMIN_COOKIE_AUTH } from '../../common/swagger/swagger.js';
import {
  GetAdminInviteCodesQueryDto,
  GetAdminInviteCodesResponseDto,
} from './dto/get-invite-codes.dto.js';
import {
  PostAdminInviteCodesBatchDto,
  PostAdminInviteCodesBatchResponseDto,
} from './dto/post-invite-codes-batch.dto.js';
import { parseInviteCodeId } from './invite-code-id.js';
import { AdminInviteCodesService } from './invite-codes.service.js';

@ApiTags('InviteCodes')
@ApiCookieAuth(ADMIN_COOKIE_AUTH)
@UseGuards(AdminAuthGuard)
@Controller('invite-codes')
export class AdminInviteCodesController {
  constructor(private readonly codes: AdminInviteCodesService) {}
  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '운영자 초대 코드 목록 (최근 발급순, 페이지당 20건)' })
  @ApiOkResponse({ type: GetAdminInviteCodesResponseDto })
  list(@Query() query: GetAdminInviteCodesQueryDto) {
    return this.codes.list(query);
  }

  @Post('batch')
  @ApiOperation({ summary: '운영자 초대 코드 일괄 발급' })
  @ApiCreatedResponse({ type: PostAdminInviteCodesBatchResponseDto })
  batch(@Req() request: AuthRequest, @Body() body: PostAdminInviteCodesBatchDto) {
    if (!request.admin) throw new UnauthorizedException();
    return this.codes.batch(request.admin.id, body);
  }

  @Post(':id/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '사용 전 운영자 초대 코드 폐기' })
  @ApiParam({ name: 'id', type: Number })
  @ApiNoContentResponse({ description: '폐기 완료 또는 이미 폐기됨' })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto, description: '이미 사용된 코드예요.' })
  revoke(@Param('id') id: string) {
    return this.codes.revoke(parseInviteCodeId(id));
  }
}
