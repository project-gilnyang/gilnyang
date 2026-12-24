// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/admin/maintenance/maintenance.repository.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — maintenance.service.ts가 불러 써요. DB를 직접 만지는 건 이 파일뿐이에요.
// 📚 근거 — ERD `maintenance_settings`(행은 `id = 1` 하나뿐, CHECK `id = 1`), 01 §7.3(`A5`)
// 🧭 참고할 완성 코드 — admin/notices/notices.repository.ts(어드민 쓰기), maintenance/maintenance.repository.ts(같은 테이블 읽기)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일 (딱 하나)
//   점검 설정 한 줄을 **저장**해요. 읽기는 사용자용 `maintenance/maintenance.repository.ts`가 이미 해서
//   어드민 service는 사용자용 service(`MaintenanceService.getMaintenance`)를 불러 그대로 써요.
//
// 알아 둘 점
//   - 테이블에는 행이 최대 1개(`id = 1`)예요. 아직 행이 없을 수 있어서 "있으면 고치고 없으면 만든다"(upsert)로 저장해요.
//   - 누가 마지막으로 저장했는지 `updated_by_admin_id`에 남겨요(`updated_at`은 DB가 알아서 갱신해요).
//   - 시각(`startAt`·`endAt`)은 service가 `Date`로 바꿔서 넘겨요. 여기서는 값을 해석하지 않고 그대로 저장해요.

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

/** DB에 저장할 점검 설정의 값과 타입, service가 검사·정리를 마친 값만 들어와요. */
export interface SaveMaintenanceInput {
  isActive: boolean;
  startAt: Date | null;
  endAt: Date | null;
  message: string | null;
}

@Injectable()
export class AdminMaintenanceRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 점검 설정을 저장해요
   * upsert 사용 : 행이 없으면 만들고, 있으면 덮어써요.
   * 점검 기능을 설정할 때 마다 설정한 admin 계정이 점검 테이블의 updatedByAdminId 컬럼에 저장됨
   **/
  save(adminId: number, input: SaveMaintenanceInput) {
    return this.prisma.db.orm.public.MaintenanceSetting.upsert({
      // 행이 없을 때: id를 1로 고정해서 만들어요(테이블의 단일 행 규칙).
      create: { id: 1, ...input, updatedByAdminId: adminId },

      // 행이 있을 때: 네 값과 마지막 저장자를 덮어써요.
      update: { ...input, updatedByAdminId: adminId },
    });
  }
}
