// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 비즈니스 정책
// 📍 이 파일: apps/server/src/invite-codes/invite-codes.service.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — invite-codes.controller.ts, invite-codes.module.ts, invite-codes.repository.ts, invite-codes.service.spec.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 수호집사 평생 3개; A incrementInviteIssued 호출; 원자 consume; 발급자 알림 커밋 후.
// GET /api/v1/me/invite-codes | 가드 M, A, G, S | 내 코드 + 발급 수 (사용자 비공개)
// POST /api/v1/me/invite-codes | 가드 M, A, G, S | 발급 (평생 3개, A `incrementInviteIssued`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `InviteCodeService.consume(tx, code, userId)` | 코드 원자 사용 | **함수 안**: 발급자 `INVITE_USED` (수호집사 코드만) | D 승급 A
// `NoticeService.removeReadsByUser(tx, userId)` | 탈퇴자의 공지 읽음 기록 삭제 | 없음 | A 탈퇴
export {};
