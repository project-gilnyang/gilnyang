// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Jest 단위 테스트
// 📍 이 파일: apps/server/src/admin/users/users.service.spec.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — users.controller.ts, users.module.ts, users.repository.ts, users.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 5.2 `users` — 회원
//
// 어드민 담당 화면: A3 — 사용자 관리
// 성공·권한 거부·경합·경계값 검증. Mock은 실제 DB 경합 검증을 대체하지 않음.
// 탈퇴 익명화 및 14일 재가입 차단; 다른 담당의 삭제 함수 호출. Cron ③은 매일 03:00 KST.
// GET /api/admin/v1/users | 가드 Adm | 사용자 목록
// GET /api/admin/v1/users/:userId | 가드 Adm | 상세
// POST /api/admin/v1/users/:userId/suspend | 가드 Adm | 정지 (D 함수로 요청 SOS 마감 · 수락 SOS 재오픈)
// POST /api/admin/v1/users/:userId/unsuspend | 가드 Adm | 정지 해제
export {};
