// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Jest 단위 테스트
// 📍 이 파일: apps/server/src/users/users.service.spec.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — users.controller.ts, users.module.ts, users.repository.ts, users.scheduler.ts, users.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 5.2 `users` — 회원
//
// 성공·권한 거부·경합·경계값 검증. Mock은 실제 DB 경합 검증을 대체하지 않음.
// 탈퇴 익명화 및 14일 재가입 차단; 다른 담당의 삭제 함수 호출. Cron ③은 매일 03:00 KST.
// DELETE /api/v1/users/me | 가드 M, A, S | 탈퇴 (익명화 · 14일 해시 · B · C · D · E 함수 호출)
// GET /api/v1/me | 가드 M, A, S | 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// PATCH /api/v1/me/profile | 가드 M, A, S | 닉네임 2~10자 · 사진. 중복 · 금칙어 → `MY6`
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`
export {};
