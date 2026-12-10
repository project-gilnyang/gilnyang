// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/admin/maintenance/maintenance.module.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — maintenance.controller.ts, maintenance.repository.ts, maintenance.service.spec.ts, maintenance.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A5 — 서비스 점검
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// 사용자 GET 점검 및 어드민 전체는 점검 가드 예외.
// GET /api/admin/v1/maintenance | 가드 Adm | 점검 설정
// PUT /api/admin/v1/maintenance | 가드 Adm | 점검 저장 (즉시 적용)
export {};
