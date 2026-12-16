// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/care-logs/care-logs.service.ts
// 🔨 상태: 공유 함수 스텁(removeTodayBySpot) — 실제 구현은 12/18 예정. API 함수는 미구현.
// 🔗 협력 및 연결 — care-logs.controller.ts, care-logs.module.ts, care-logs.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 하루 밥자리당 기록 1개; KST DATE; SOS_NEIGHBOR 직접 해제 금지; 메모 0자는 삭제.
// GET /api/v1/care-logs/calendar | 가드 M, A, G, S | 달력 범위 + 주황 점 날짜
// GET /api/v1/care-logs?date= | 가드 M, A, G, S | 그날 밥자리 · 급식 상태 · 메모 · `hasEverCreatedSpot`
// POST /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 기록 (`targetDate` ≠ 오늘이면 `400`)
// DELETE /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 해제 (`SOS_NEIGHBOR`는 불가)
// PUT /api/v1/feeding-spots/:spotId/care-memo | 가드 M, A, G, S | 오늘 메모 저장 · 수정 · 0자 삭제
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
import { Injectable } from '@nestjs/common';

// ── 임시 트랜잭션 타입 ─────────────────────────────────────────
// 트랜잭션(tx)의 실제 타입은 A가 common/transaction에서 정해요(아직 없음).
// unknown은 "아무 값이나 받을 수 있지만, 안에서 함부로 쓸 수는 없는" 타입이라
// 부르는 쪽(C)이 무엇을 넘겨도 타입 오류가 나지 않아요.
// TODO(A 확정 후): A의 트랜잭션 타입으로 바꿔요.
type Tx = unknown;

/** removeTodayBySpot의 결과. C가 누적 급식 수를 줄일지(-1) 판단할 때 써요(정책 04 §9.1). */
export interface RemoveTodayResult {
  /** 오늘 급식 기록(care_logs)이 실제로 지워졌으면 true */
  removedLog: boolean;
}

// @Injectable(): NestJS가 이 클래스를 하나만 만들어 두고, 필요한 곳(생성자)에 넣어 줘요.
// 클래스 이름은 정책 문서의 이름(CareLogService)을 그대로 써요. 파일 이름과 달라도 괜찮아요.
@Injectable()
export class CareLogService {
  /**
   * 밥자리의 오늘(KST) 급식 기록과 돌봄 메모를 지워요. (정책 04 §9.1)
   * 부르는 곳: C 밥자리 삭제 · softDeleteAllByAuthor (같은 트랜잭션 안에서)
   *
   * 🚧 스텁: 아직 아무것도 지우지 않고 "지운 기록 없음"을 돌려줘요.
   *    C가 밥자리 삭제를 개발하는 동안 이 함수를 불러도 오류가 나지 않게 하려는 거예요.
   *    실제 구현(12/18): 오늘(KST) care_logs · care_memos 삭제 → 지운 기록이 있으면 removedLog: true
   */
  // async 함수는 항상 Promise를 돌려줘요. 실제 구현은 DB를 기다려야(await) 하니 지금부터 모양을 맞춰 둬요.
  // 매개변수 이름 앞의 _는 "아직 일부러 안 쓴다"는 표시예요. 우리 lint는 _만으로는 봐주지 않아서
  // 아래 한 줄로 이 함수에서만 "안 쓰는 변수" 검사를 꺼요. 실제 구현 때 _와 이 줄을 함께 지워요.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- 스텁: 매개변수는 실제 구현(12/18)에서 써요
  async removeTodayBySpot(_tx: Tx, _spotId: number): Promise<RemoveTodayResult> {
    return { removedLog: false };
  }
}
