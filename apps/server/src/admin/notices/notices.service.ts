// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 비즈니스 정책
// 📍 이 파일: apps/server/src/admin/notices/notices.service.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — notices.controller.ts, notices.module.ts, notices.repository.ts, notices.service.spec.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A4 — 공지 관리
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 상세 읽음 기록; 소프트 삭제; 등록 시 A sendNoticePush, 수정 시 재알림 없음.
// GET /api/admin/v1/notices | 가드 Adm | 공지 목록
// GET /api/admin/v1/notices/:id | 가드 Adm | 공지 상세
// POST /api/admin/v1/notices | 가드 Adm | 등록 + 웹 푸시 (A `sendNoticePush`)
// PATCH /api/admin/v1/notices/:id | 가드 Adm | 수정 (게시일 유지 · 재알림 없음)
// DELETE /api/admin/v1/notices/:id | 가드 Adm | 소프트 삭제
export {};
