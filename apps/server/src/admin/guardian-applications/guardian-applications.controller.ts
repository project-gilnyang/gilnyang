// 담당 E · 정책 05 §7.1, 06 §3. 어드민 인증만 적용하므로 점검 중에도 심사할 수 있다.
import {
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
import { GetAdminGuardianApplicationResponseDto } from './dto/get-guardian-applications-id.dto.js';
import {
  GetAdminGuardianApplicationsQueryDto,
  GetAdminGuardianApplicationsResponseDto,
} from './dto/get-guardian-applications.dto.js';
import { parseApplicationId } from './guardian-application-id.js';
import { AdminGuardianApplicationsService } from './guardian-applications.service.js';

@ApiTags('GuardianApplications')
@ApiCookieAuth(ADMIN_COOKIE_AUTH)
@UseGuards(AdminAuthGuard)
@Controller('guardian-applications')
export class AdminGuardianApplicationsController {
  constructor(private readonly applications: AdminGuardianApplicationsService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary:
      '승급 신청 상태·닉네임 검색 (심사 중 접수순, 승인·반려 처리일 최신순, 전체 신청일 최신순, 20건)',
  })
  @ApiOkResponse({ type: GetAdminGuardianApplicationsResponseDto })
  list(@Query() query: GetAdminGuardianApplicationsQueryDto) {
    return this.applications.list(query);
  }

  @Get(':id')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: '승급 신청 상세 (처리 완료 포함)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: GetAdminGuardianApplicationResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: '없는 신청 또는 탈퇴로 삭제된 신청' })
  detail(@Param('id') id: string) {
    return this.applications.detail(parseApplicationId(id));
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '승급 신청 즉시 승인' })
  @ApiParam({ name: 'id', type: Number })
  @ApiNoContentResponse()
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '이미 처리되었거나 상태가 바뀐 신청 또는 기존 활동 동네와의 충돌',
  })
  approve(@Param('id') id: string, @Req() request: AuthRequest) {
    if (!request.admin) throw new UnauthorizedException();
    return this.applications.approve(parseApplicationId(id), request.admin.id);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '승급 신청 즉시 반려 (사유 없음)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiNoContentResponse()
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '이미 처리되었거나 상태가 바뀐 신청',
  })
  reject(@Param('id') id: string, @Req() request: AuthRequest) {
    if (!request.admin) throw new UnauthorizedException();
    return this.applications.reject(parseApplicationId(id), request.admin.id);
  }
}
