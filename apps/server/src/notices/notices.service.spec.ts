// ══════════════════════════════════════════════════════════════
// 👤 담당: E — Jest 단위 테스트
// 📍 이 파일: apps/server/src/notices/notices.service.spec.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — notices.controller.ts, notices.module.ts, notices.repository.ts, notices.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 성공·권한 거부·경합·경계값 검증. Mock은 실제 DB 경합 검증을 대체하지 않음.
// 상세 읽음 기록; 소프트 삭제; 등록 시 A sendNoticePush, 수정 시 재알림 없음.
// GET /api/v1/notices | 가드 M, A, S | 공지 목록
// GET /api/v1/notices/:id | 가드 M, A, S | 공지 상세 + 읽음 기록 (삭제면 `404`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `InviteCodeService.consume(tx, code, userId)` | 코드 원자 사용 | **함수 안**: 발급자 `INVITE_USED` (수호집사 코드만) | D 승급 A
// `NoticeService.removeReadsByUser(tx, userId)` | 탈퇴자의 공지 읽음 기록 삭제 | 없음 | A 탈퇴
export {};
