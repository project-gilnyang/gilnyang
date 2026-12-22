// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/maintenance/maintenance.controller.ts
// 🔨 상태: 구현 (2026-12-22)
// 🔗 협력 및 연결 — maintenance.service.ts를 부르기만 해요. maintenance.module.ts에 등록돼요.
// 📚 근거 — 01 §8 #13 `GET /api/v1/maintenance | 가드 없음 | 점검 여부 (점검 중에도 응답)`, §3.2 점검 가드 예외.
// 🧭 참고할 완성 코드 — users/users.controller.ts의 `getMe`
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일
//   주소 `GET /api/v1/maintenance`를 받아서 service의 결과를 그대로 돌려줘요. DB는 직접 만지지 않아요.
//
// ⚠️ users.controller.ts와 다른 점 — "가드를 하나도 붙이지 않아요"
//   - 앱을 다시 열 때 프론트가 이 주소로 "점검이 끝났나?"를 물어봐요.
//     여기에 MaintenanceGuard(점검 중이면 503)를 붙이면 점검 중에는 이 질문 자체가 막혀서 영영 점검이 끝났는지 알 수 없어요.
//   - 로그인 전에도 불러야 해서 AuthGuard도 붙이지 않아요.
//   → `@UseGuards(...)` 줄이 아예 없어야 해요. (MaintenanceGuard 안에도 이 주소는 예외로 통과시키는 코드가 이미 있어요.)

import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MaintenanceService } from './maintenance.service.js';
import { GetMaintenanceResponseDto } from './dto/get-maintenance.dto.js';

@ApiTags('maintenance')
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get()
  @ApiOperation({ summary: '점검 여부 조회 (점검 중에도 응답)' })
  @ApiOkResponse({ type: GetMaintenanceResponseDto })
  async getMaintenance(): Promise<GetMaintenanceResponseDto> {
    return await this.maintenanceService.getMaintenance();
  }
}
