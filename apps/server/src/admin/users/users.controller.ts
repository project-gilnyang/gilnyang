// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점 (어드민 사용자 관리 `A3`)
// 📍 이 파일: apps/server/src/admin/users/users.controller.ts
// 🔨 상태: 구현(2026-12-26)
// 🔗 협력 및 연결 — users.service.ts, users.module.ts, user-id.ts, dto/*.ts, common/guards/admin-auth.guard.ts
// 📚 근거 — 01 §7.2(`A3`), 06 §8.2
// 🧭 참고할 완성 코드 — admin/notices/notices.controller.ts, admin/maintenance/maintenance.controller.ts
// ══════════════════════════════════════════════════════════════
//
// GET  /api/admin/v1/users                  | 가드 Adm | 사용자 목록 (역할·상태 필터, 닉네임 검색, 페이지 20건)
// GET  /api/admin/v1/users/:userId          | 가드 Adm | 상세
// POST /api/admin/v1/users/:userId/suspend  | 가드 Adm | 정지 (D 함수로 요청 SOS 마감 · 수락 SOS 재오픈) → 204
// POST /api/admin/v1/users/:userId/unsuspend| 가드 Adm | 정지 해제 → 204
//
// 이 파일이 하는 일: 요청 검사(DTO)·Swagger 설명·가드만 맡고 실제 일은 service에 넘겨요(DB 직접 접근 금지).
// 점검 가드는 붙이지 않아요. 점검 중에도 어드민은 동작해야 해서요(01 §7).
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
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
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { ADMIN_COOKIE_AUTH } from '../../common/swagger/swagger.js';
import { GetAdminUserResponseDto } from './dto/get-users-userid.dto.js';
import { GetAdminUsersQueryDto, GetAdminUsersResponseDto } from './dto/get-users.dto.js';
import { parseUserId } from './user-id.js';
import { AdminUsersService } from './users.service.js';

@ApiTags('Users')
@ApiCookieAuth(ADMIN_COOKIE_AUTH) // Swagger 화면에서 어드민 쿠키로 인증하는 API라고 표시해요.
@UseGuards(AdminAuthGuard) // 네 API 모두 로그인한 운영자만 쓸 수 있어요(쿠키가 없거나 틀리면 401).
@Controller('users') // 주소 앞부분 `/api/admin/v1`은 app.module의 RouterModule이 붙여 줘요.
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  /** GET 사용자 목록 - 최근 가입순, 한 페이지 20건이에요. */
  @Get()
  @ApiOperation({
    summary: '사용자 목록 (역할·상태 필터, 닉네임 검색, 최근 가입순, 페이지당 20건)',
    description:
      '탈퇴한 사용자는 nickname·provider·role이 null이에요. 닉네임 검색과 역할 필터에는 탈퇴한 사용자가 나오지 않아요.',
  })
  @ApiOkResponse({ type: GetAdminUsersResponseDto })
  list(@Query() query: GetAdminUsersQueryDto) {
    return this.users.list(query);
  }

  /** GET 사용자 상세 - 없는 사용자(또는 숫자가 아닌 id)는 404예요. */
  @Get(':userId')
  @ApiOperation({ summary: '사용자 상세 (개인정보 없음, 수호집사는 초대 코드 목록 포함)' })
  @ApiParam({ name: 'userId', type: Number })
  @ApiOkResponse({ type: GetAdminUserResponseDto })
  detail(@Param('userId') userId: string) {
    return this.users.detail(parseUserId(userId));
  }

  /** POST 정지 - 트랜잭션(진행중인 SOS 마감과 재오픈이 같이 바뀜) 탈퇴한 계정이면 409예요. */
  @Post(':userId/suspend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '계정 정지 (요청한 SOS 마감 · 수락한 SOS 재오픈, 기간·사유 없음)',
  })
  @ApiParam({ name: 'userId', type: Number })
  @ApiNoContentResponse({ description: '정지 성공 시 본문 없음. 이미 정지 상태여도 204' })
  suspend(@Param('userId') userId: string) {
    return this.users.suspend(parseUserId(userId));
  }

  /** POST 정지 해제 - 상태만 복구, SOS는 복구하지 않아요. 탈퇴한 계정이면 409예요. */
  @Post(':userId/unsuspend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '정지 해제 (상태만 되돌림, SOS 복구 없음)' })
  @ApiParam({ name: 'userId', type: Number })
  @ApiNoContentResponse({ description: '해제 성공 시 본문 없음. 정지 상태가 아니어도 204' })
  unsuspend(@Param('userId') userId: string) {
    return this.users.unsuspend(parseUserId(userId));
  }
}
