// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/maintenance/maintenance.repository.ts
// 🔨 상태: 구현 (2026-12-22)
// 🔗 협력 및 연결 — maintenance.service.ts가 불러 써요. DB를 직접 만지는 건 이 파일뿐이에요.
// 📚 근거 — ERD `maintenance_settings`(§3 ⑲): 행은 1개뿐(`id = 1`).
// 🧭 참고할 완성 코드 — users/users.repository.ts의 `findById`, common/guards/maintenance.guard.ts(같은 테이블을 읽어요)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일 (딱 하나)
//   점검 설정 한 줄을 DB에서 읽어서 그대로 돌려줘요. 가공(시각 변환 등)은 하지 않아요 — 그건 service 몫이에요.
//
// 알아 둘 점
//   - 테이블에는 행이 최대 1개예요(id = 1). 그런데 아직 아무도 행을 넣지 않아서 **행이 없을 수도 있어요**.
//     그래서 결과는 "행" 또는 "null"이에요(없다고 오류를 내지 않아요).
//   - 읽기만 해서 트랜잭션(tx)은 필요 없어요.

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class MaintenanceRepository {
  constructor(private readonly prisma: PrismaService) {}

  findSetting() {
    return this.prisma.db.orm.public.MaintenanceSetting.first({ id: 1 });
  }
}
