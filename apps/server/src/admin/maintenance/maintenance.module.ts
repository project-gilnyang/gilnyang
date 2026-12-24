// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/admin/maintenance/maintenance.module.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — maintenance.controller.ts, maintenance.service.ts, maintenance.repository.ts, 사용자용 maintenance/maintenance.module.ts
// 📚 근거 — 01 §7.3(`A5`), 06 §8.2
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 컨트롤러·서비스·repository를 한 묶음으로 등록해요.
// 사용자용 `MaintenanceModule`을 가져오는(imports) 이유: 그 모듈이 내보내는(exports) `MaintenanceService`로
//   "DB 행 → 응답 모양(시각 +09:00)" 변환을 중복 없이 쓰기 위해서예요.
// 어드민 라우터(`/api/admin/v1`)에 붙는 건 app.module.ts의 ADMIN_API_MODULES 등록이 해요.
import { Module } from '@nestjs/common';
import { MaintenanceModule } from '../../maintenance/maintenance.module.js';
import { AdminMaintenanceController } from './maintenance.controller.js';
import { AdminMaintenanceRepository } from './maintenance.repository.js';
import { AdminMaintenanceService } from './maintenance.service.js';

@Module({
  imports: [MaintenanceModule],
  controllers: [AdminMaintenanceController],
  providers: [AdminMaintenanceService, AdminMaintenanceRepository],
})
export class AdminMaintenanceModule {}
