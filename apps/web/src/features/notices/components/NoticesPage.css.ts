// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/notices/components/NoticesPage.css.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — NoticesPage.tsx. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 상세 읽음 기록; 소프트 삭제; 등록 시 A sendNoticePush, 수정 시 재알림 없음.
// GET /api/v1/notices | 가드 M, A, S | 공지 목록
// GET /api/v1/notices/:id | 가드 M, A, S | 공지 상세 + 읽음 기록 (삭제면 `404`)
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export {};
