// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/admin/maintenance/maintenance.service.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — maintenance.controller.ts가 부르고, maintenance.repository.ts(저장)와 사용자용 MaintenanceService(조회·변환)를 써요.
// 📚 근거 — 01 §7.3(`A5`: 수동 토글만·예약 자동 전환 없음·저장하면 즉시 적용·안내 문구 비우면 기본 문구·시간 상자는 시작/종료가 둘 다 있을 때만), 06 §8.2
// 🧭 참고할 완성 코드 — maintenance/maintenance.service.ts(DB 행 → KST 응답), admin/notices/notices.service.ts
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일
//   1) 조회: 사용자용 `MaintenanceService.getMaintenance()`를 그대로 써서 응답을 만들어요
//      (행이 없으면 `{ isActive: false, 나머지 null }`, 시각은 `+09:00` 문자열).
//   2) 저장: 요청을 정리·검사한 뒤 repository로 저장하고, 저장된 결과를 같은 응답 모양으로 돌려줘요.
//
// 저장할 때 service가 하는 정리·검사
//   ┌ 시각 문자열 → Date : 시간대가 붙은 문자열이라 `new Date(...)`가 한국 시간 그대로 정확히 읽어요.
//   ├ 시각 순서 검사   : 시작과 종료가 둘 다 있고 종료가 시작보다 앞서면 400.
//   │                    (한쪽만 있는 건 허용해요. 저장은 되고 화면의 시간 상자만 숨겨져요.)
//   └ 안내 문구 정리   : 앞뒤 공백을 지우고, 비어 있으면 null로 저장해요(기본 문구는 사용자 화면이 채워요).
//
// 알아 둘 점
//   - 켜고 끄기는 수동뿐이에요. `startAt`·`endAt`은 안내 화면에 보여 주는 값일 뿐 자동으로 켜거나 끄지 않아요.
//   - 저장 즉시 적용돼요. `MaintenanceGuard`가 요청마다 DB의 `is_active`를 읽기 때문에 따로 할 일이 없어요.
//   - 어드민 API는 점검 중에도 동작해요(가드 예외). 그래서 점검을 켠 운영자도 같은 화면에서 끌 수 있어요.

import { BadRequestException, Injectable } from '@nestjs/common';
import { MaintenanceService } from '../../maintenance/maintenance.service.js';
import { GetAdminMaintenanceResponseDto } from './dto/get-maintenance.dto.js';
import { PutMaintenanceDto } from './dto/put-maintenance.dto.js';
import { AdminMaintenanceRepository } from './maintenance.repository.js';

@Injectable()
export class AdminMaintenanceService {
  constructor(
    private readonly maintenanceRepository: AdminMaintenanceRepository,
    private readonly maintenanceService: MaintenanceService,
  ) {}

  /** 현재 점검 설정을 조회해요(`A5` 화면을 열 때 폼의 초기값으로 써요).
   * 점검 설정 조회는 일반 사용자의 maintenance.service에 구현함
   */
  getSetting(): Promise<GetAdminMaintenanceResponseDto> {
    return this.maintenanceService.getMaintenance();
  }

  /** 점검 설정을 저장하고, 저장된 값을 조회와 같은 모양으로 돌려줘요. */
  async saveSetting(
    adminId: number,
    dto: PutMaintenanceDto,
  ): Promise<GetAdminMaintenanceResponseDto> {
    //문자열 타입의 시간 값을 실제 시간으로 바꿔줌 -> new Date()
    const startAt = dto.startAt === null ? null : new Date(dto.startAt);
    const endAt = dto.endAt === null ? null : new Date(dto.endAt);

    // 종료 시점이 시작 시점보다 앞서는 경우(12/24 22:00 ~ 12/24 02:00)만 날짜를 잘못 고른 것이라 저장하지 않아요.
    if (startAt !== null && endAt !== null && endAt.getTime() < startAt.getTime()) {
      throw new BadRequestException('종료 시각은 시작 시각보다 늦어야 해요.');
    }

    //입력값이 띄어쓰기만 있는 경우 빈 값 null 로 처리해줌
    const message = dto.message?.trim() || null;

    await this.maintenanceRepository.save(adminId, {
      isActive: dto.isActive,
      startAt,
      endAt,
      message,
    });
    return this.maintenanceService.getMaintenance();
  }
}
