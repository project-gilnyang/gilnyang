// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/care-logs/dto/put-feeding-spots-spotid-care-memo.dto.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — delete-feeding-spots-spotid-care-log.dto.ts, get-care-logs-calendar.dto.ts, get-care-logs-date.dto.ts, post-feeding-spots-spotid-care-log.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// PUT /api/v1/feeding-spots/:spotId/care-memo | 가드 M, A, G, S
// 오늘 메모 저장 · 수정 · 0자 삭제
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
export {};
