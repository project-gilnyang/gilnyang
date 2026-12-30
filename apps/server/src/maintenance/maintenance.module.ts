// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/maintenance/maintenance.module.ts
// 🔨 상태: TODO 뼈대 — 구현 (2026-12-22)
// 🔗 협력 및 연결 — controller·service·repository를 묶어요. app.module.ts의 USER_API_MODULES에 등록돼요.
// 📚 근거 — 01 §8 #13 `GET /api/v1/maintenance`.
// 🧭 참고할 완성 코드 — notifications/notifications.module.ts (가장 단순한 모양)
// ══════════════════════════════════════════════════════════════
import { Module } from '@nestjs/common';
import { MaintenanceController } from './maintenance.controller.js';
import { MaintenanceRepository } from './maintenance.repository.js';
import { MaintenanceService } from './maintenance.service.js';

@Module({
  controllers: [MaintenanceController],
  providers: [MaintenanceRepository, MaintenanceService],
  // 어드민 점검 설정(admin/maintenance)이 "DB 행 → 응답 모양" 변환을 그대로 쓰도록 서비스를 내보내요.
  exports: [MaintenanceService],
})
export class MaintenanceModule {}
