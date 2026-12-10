// ══════════════════════════════════════════════════════════════
// 👤 담당: E — NestJS DI 연결
// 📍 이 파일: apps/server/src/admin/guardian-applications/guardian-applications.module.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — guardian-applications.controller.ts, guardian-applications.service.spec.ts, guardian-applications.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A2 — 승급 심사 조회 및 화면/API 연결; 실제 승인·반려는 D의 GuardianApplicationService 호출
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// E는 심사 조회와 화면, 승인/반려는 D 함수 호출; 경합 409.
// GET /api/admin/v1/guardian-applications | 가드 Adm | 심사 목록 (`PENDING` 오래된 순, 20건)
// GET /api/admin/v1/guardian-applications/:id | 가드 Adm | 상세 (이전 신청 · 증빙 · 동네)
// POST /api/admin/v1/guardian-applications/:id/approve | 가드 Adm | 즉시 승인 → **D `approve`** (경합 → `409`)
// POST /api/admin/v1/guardian-applications/:id/reject | 가드 Adm | 즉시 반려 → **D `reject`** (사유 없음)
export {};
