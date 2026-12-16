// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/admin/src/app/(console)/notices/page.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A4 — 공지 관리
// 상세 읽음 기록; 소프트 삭제; 등록 시 A sendNoticePush, 수정 시 재알림 없음.
// GET /api/admin/v1/notices | 가드 Adm | 공지 목록
// GET /api/admin/v1/notices/:id | 가드 Adm | 공지 상세
// POST /api/admin/v1/notices | 가드 Adm | 등록 + 웹 푸시 (A `sendNoticePush`)
// PATCH /api/admin/v1/notices/:id | 가드 Adm | 수정 (게시일 유지 · 재알림 없음)
// DELETE /api/admin/v1/notices/:id | 가드 Adm | 소프트 삭제
// 화면: A4 공지 목록, A4-4 빈 목록
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
export default function Page() {
  return null;
}
