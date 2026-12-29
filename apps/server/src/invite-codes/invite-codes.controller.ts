// 담당 E · MY14·MY15 수호집사 초대 코드 (정책 05 §6.8)
import { Controller, Get, Header, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { GuardianGuard } from '../common/guards/guardian.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import { ErrorResponseDto } from '../common/swagger/error-response.dto.js';
import { USER_COOKIE_AUTH } from '../common/swagger/swagger.js';
import { GetMeInviteCodesResponseDto } from './dto/get-me-invite-codes.dto.js';
import { PostMeInviteCodesResponseDto } from './dto/post-me-invite-codes.dto.js';
import { MyInviteCodesService } from './my-invite-codes.service.js';

@ApiTags('InviteCodes')
@ApiCookieAuth(USER_COOKIE_AUTH)
@ApiForbiddenResponse({ type: ErrorResponseDto, description: '수호집사 권한 없음 또는 정지 계정' })
@UseGuards(MaintenanceGuard, AuthGuard, GuardianGuard, SuspendedUserGuard)
@Controller('me/invite-codes')
export class InviteCodesController {
  constructor(private readonly mine: MyInviteCodesService) {}
  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '내 초대 코드와 누적 발급 수' })
  @ApiOkResponse({ type: GetMeInviteCodesResponseDto })
  list(@ReqUser() user: RequestUser) {
    return this.mine.list(user.id);
  }

  @Post()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '수호집사 초대 코드 1개 발급 (평생 최대 3개)' })
  @ApiCreatedResponse({ type: PostMeInviteCodesResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'INVITE_LIMIT_REACHED · 더 이상 발급할 수 없어요.',
  })
  issue(@ReqUser() user: RequestUser) {
    return this.mine.issue(user.id);
  }
}
