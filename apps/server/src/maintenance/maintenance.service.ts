// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/maintenance/maintenance.service.ts
// 🔨 상태: 구현 (2026-12-22)
// 🔗 협력 및 연결 — maintenance.controller.ts가 부르고, maintenance.repository.ts에서 DB 값을 받아요.
// 📚 근거 — 01 §8 `GET /api/v1/maintenance`(응답 예시), §3.2(점검 가드), ERD `maintenance_settings`.
// 🧭 참고할 완성 코드 — users/users.service.ts의 `getMe`(날짜를 KST 문자열로 바꾸는 부분), common/guards/maintenance.guard.ts(같은 변환)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일 (딱 하나)
//   repository가 읽어 온 DB 한 줄을, 프론트에 내려줄 응답 모양(GetMaintenanceResponseDto)으로 바꿔요.
//
//   DB 행                                   →  응답
//   ─────────────────────────────────────────────────────────────────────────────
//   행이 없음(아직 아무도 설정 안 함)        →  { isActive: false, startAt: null, endAt: null, message: null }
//   행이 있음                                →  { isActive, startAt(KST 문자열|null), endAt(KST 문자열|null), message }
//
// 알아 둘 점
//   - 행이 없는 건 오류가 아니라 "점검 중이 아님"이에요. 404/500을 내면 안 돼요(프론트가 앱을 다시 열 때마다 이걸 불러요).
//   - 시각은 DB에서 Date로 오지만 응답은 한국 시간 문자열("2026-12-10T02:00:00+09:00")이에요.
//     `toKst(날짜).format()`을 쓰면 돼요. toKst는 '@gilnyang/shared'에서 가져와요(users.service.ts가 쓰는 방식 그대로).
//   - 시각이 null(비어 있음)이면 변환하지 말고 null을 그대로 두세요(null에 toKst를 부르면 오류예요).
//   - message는 비어 있으면 null 그대로 내려요. 기본 문구는 프론트(MaintenancePage)가 채워요.

import { Injectable } from '@nestjs/common';
import { MaintenanceRepository } from './maintenance.repository.js';
import { GetMaintenanceResponseDto } from './dto/get-maintenance.dto.js';
import { toKst } from '@gilnyang/shared';

@Injectable()
export class MaintenanceService {
  constructor(private readonly maintenanceRepository: MaintenanceRepository) {}

  async getMaintenance(): Promise<GetMaintenanceResponseDto> {
    const result = await this.maintenanceRepository.findSetting();
    return result === null
      ? { isActive: false, startAt: null, endAt: null, message: null }
      : {
          isActive: result.isActive,
          startAt: result.startAt ? toKst(result.startAt).format() : null,
          endAt: result.endAt ? toKst(result.endAt).format() : null,
          message: result.message,
        };
  }
}
