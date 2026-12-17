// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 요청·응답 DTO
// 📍 이 파일: apps/server/src/feeding-spots/dto/get-feeding-spots-nearby.dto.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — delete-feeding-spots-spotid.dto.ts, get-feeding-spots-spotid.dto.ts, patch-feeding-spots-spotid.dto.ts, post-feeding-spots.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/feeding-spots/nearby | 가드 M, A, G, S
// 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
export {};
