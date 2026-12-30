// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/admin/maintenance/maintenance.controller.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — maintenance.service.ts, maintenance.module.ts, dto/get-maintenance.dto.ts, dto/put-maintenance.dto.ts, common/guards/admin-auth.guard.ts
// 📚 근거 — 01 §7.3(`A5`), 06 §8.2
// 🧭 참고할 완성 코드 — admin/notices/notices.controller.ts(같은 방식의 어드민 컨트롤러)
// ══════════════════════════════════════════════════════════════
//
// GET /api/admin/v1/maintenance | 가드 Adm | 점검 설정 조회
// PUT /api/admin/v1/maintenance | 가드 Adm | 점검 설정 저장(즉시 적용)
//
// 이 파일이 하는 일: 요청 본문 검사(DTO), Swagger 설명, 가드만 맡고 실제 일은 service에 넘겨요(DB 직접 접근 금지).
// 점검 가드(`MaintenanceGuard`)는 붙이지 않아요. 점검 중에도 어드민은 동작해야 해서요(01 §7).
import { Body, Controller, Get, Put, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard.js';
import { ADMIN_COOKIE_AUTH } from '../../common/swagger/swagger.js';
import { GetAdminMaintenanceResponseDto } from './dto/get-maintenance.dto.js';
import { PutMaintenanceDto } from './dto/put-maintenance.dto.js';
import { AdminMaintenanceService } from './maintenance.service.js';

@ApiTags('Maintenance')
@ApiCookieAuth(ADMIN_COOKIE_AUTH) // Swagger 화면에서 어드민 쿠키로 인증하는 API라고 표시해요.
@UseGuards(AdminAuthGuard) // 두 API 모두 로그인한 운영자만 쓸 수 있어요(쿠키가 없거나 틀리면 401).
@Controller('maintenance') // 주소 앞부분 `/api/admin/v1`은 app.module의 RouterModule이 붙여 줘요.
export class AdminMaintenanceController {
  constructor(private readonly maintenance: AdminMaintenanceService) {}

  /**
   * GET 현재 점검 설정을 조회해요(`A5` 화면을 열 때 폼의 초기값).
   * 점검 설정을 한 번도 저장한 적이 없어 DB에 행이 없으면, 오류 없이 "점검 아님"
   * (`isActive: false`, 나머지 `null`)을 보내줘요.
   */
  @Get()
  @ApiOperation({ summary: '점검 설정 조회 (행이 없으면 isActive false)' })
  @ApiOkResponse({ type: GetAdminMaintenanceResponseDto })
  getSetting() {
    return this.maintenance.getSetting();
  }

  /** PUT `저장` 버튼이에요. 설정 전체를 덮어쓰고 즉시 적용해요(확인 모달 없음). */
  @Put()
  @ApiOperation({
    summary: '점검 설정 저장 (즉시 적용, 종료가 시작보다 앞서면 400)',
    description:
      '네 필드를 모두 보내요(값이 없으면 null). 켜고 끄기는 수동뿐이고 시작·종료는 안내용이에요.',
  })
  @ApiOkResponse({ type: GetAdminMaintenanceResponseDto })
  saveSetting(@Req() request: AuthRequest, @Body() body: PutMaintenanceDto) {
    // request.admin은 AdminAuthGuard가 만들어 줘요(쿠키 검증 후 `{ id }`를 담음, 사용자의 request.user와 같은 방식).
    // 타입이 `admin?`(없을 수 있음)이라 TypeScript가 확인을 요구하고, 가드 없이 불린 경우도 막으려고 한 번 더 확인해요.
    if (!request.admin) throw new UnauthorizedException();
    return this.maintenance.saveSetting(request.admin.id, body);
  }
}
