// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/auth/dto/post-auth-refresh.dto.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — post-auth-logout.dto.ts, post-auth-oauth-provider.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/auth/refresh | 가드 M
// refresh 쿠키 → 서명 · 90일 상한 · `status = ACTIVE` 확인 → 새 쿠키 2개. 정지면 `403 USER_SUSPENDED`(쿠키 유지), 그 밖의 실패 `401` + 쿠키 삭제
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
export {};
