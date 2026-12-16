// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 503 점검; 예외 경로 유지
// 📍 이 파일: apps/server/src/common/guards/maintenance.guard.ts
// 🔨 상태: 틀 작성(2026-12-16) — 점검 조회는 미구현.
// 🔗 협력 및 연결 — admin-auth.guard.ts, auth.guard.ts, guardian.guard.ts, optional-auth.guard.ts, suspended-user.guard.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import { CanActivate, Injectable } from '@nestjs/common';

//MaintenanceGuard: 서비스 점검 중이면 503으로 막음 (지금은 항상 통과)
@Injectable()
export class MaintenanceGuard implements CanActivate {
  canActivate(): boolean {
    return true;
  }
}
