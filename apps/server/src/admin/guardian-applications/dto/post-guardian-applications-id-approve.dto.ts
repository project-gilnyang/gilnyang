// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/guardian-applications/dto/post-guardian-applications-id-approve.dto.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — get-guardian-applications-id.dto.ts, get-guardian-applications.dto.ts, post-guardian-applications-id-reject.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A2 — 승급 심사 조회 및 화면/API 연결; 실제 승인·반려는 D의 GuardianApplicationService 호출
// POST /api/admin/v1/guardian-applications/:id/approve | 가드 Adm
// 즉시 승인 → **D `approve`** (경합 → `409`)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
export {};
