// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/guardian/guardian.service.ts
// 🔨 상태: 공유 함수 스텁(approve · reject, 호출 시 501 미구현 오류) — 실제 구현은 12/18 예정. API 함수는 미구현.
// 🔗 협력 및 연결 — guardian.controller.ts, guardian.module.ts, guardian.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.17 승급 심사 처리 — `GuardianApplicationService.approve` · `reject` (✅ 2026.12.04)
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 승급 A는 E consume → A promote → C setInitial; 승급 B 승인/반려 처리 주인은 D.
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S | 초대 코드 즉시 승급 (E `consume` → A `promote` → C `setInitial`)
// GET /api/v1/guardian/applications/me | 가드 M, A | 내 심사 중 신청
// POST /api/v1/guardian/applications | 가드 M, A, S | 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`

import { Injectable, NotImplementedException } from '@nestjs/common';

// TODO(A 확정 후): A의 트랜잭션 타입으로 바꿔요.
type Tx = unknown;
@Injectable()
export class GuardianApplicationService {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- 스텁: 실제 구현(12/18)에서 써요
  async approve(_tx: Tx, _applicationId: number, _adminId: number): Promise<never> {
    throw new NotImplementedException('승급 심사 처리는 아직 구현 전이에요 (D, 12/18 예정)');
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- 스텁: 실제 구현(12/18)에서 써요
  async reject(_tx: Tx, _applicationId: number, _adminId: number): Promise<never> {
    throw new NotImplementedException('승급 심사 처리는 아직 구현 전이에요 (D, 12/18 예정)');
  }
}
