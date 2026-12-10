// ══════════════════════════════════════════════════════════════
// 👤 담당: E — NestJS DI 연결
// 📍 이 파일: apps/server/src/admin/invite-codes/invite-codes.module.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — invite-codes.controller.ts, invite-codes.repository.ts, invite-codes.service.spec.ts, invite-codes.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A7 — 운영자 초대 코드 관리
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// 수호집사 평생 3개; A incrementInviteIssued 호출; 원자 consume; 발급자 알림 커밋 후.
// GET /api/admin/v1/invite-codes | 가드 Adm | 운영자 코드 목록
// POST /api/admin/v1/invite-codes/batch | 가드 Adm | 1~10개 발급 (메모 ≤30)
// POST /api/admin/v1/invite-codes/:id/revoke | 가드 Adm | 사용 전 코드 회수
export {};
