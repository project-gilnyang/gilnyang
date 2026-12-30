// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/maintenance/dto/get-maintenance.dto.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — put-maintenance.dto.ts(저장 요청), maintenance.controller.ts(응답 타입), 사용자용 maintenance/dto/get-maintenance.dto.ts(같은 모양)
// 📚 근거 — 01 §7.3(`A5`), 06 §8.2, ERD `maintenance_settings`
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일
//   `GET /api/admin/v1/maintenance`(점검 설정 조회)와 `PUT`(저장)이 돌려줄 응답의 모양이에요.
//   사용자용 `GET /api/v1/maintenance`와 필드가 같아서 클래스를 새로 쓰지 않고 이어받아요.
//     { isActive, startAt(KST 문자열|null), endAt(KST 문자열|null), message(문자열|null) }
//   이름만 따로 두는 이유: Swagger·orval이 어드민 문서에서 `GetAdminMaintenanceResponseDto`라는 이름으로 타입을 만들게 하려고예요.
import { GetMaintenanceResponseDto } from '../../../maintenance/dto/get-maintenance.dto.js';

export class GetAdminMaintenanceResponseDto extends GetMaintenanceResponseDto {}
