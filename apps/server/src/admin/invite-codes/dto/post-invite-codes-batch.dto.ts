// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/invite-codes/dto/post-invite-codes-batch.dto.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — get-invite-codes.dto.ts, post-invite-codes-id-revoke.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A7 — 운영자 초대 코드 관리
// POST /api/admin/v1/invite-codes/batch | 가드 Adm
// 1~10개 발급 (메모 ≤30)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
export {};
