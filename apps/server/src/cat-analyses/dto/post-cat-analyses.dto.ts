// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO
// 📍 이 파일: apps/server/src/cat-analyses/dto/post-cat-analyses.dto.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — get-cat-analyses-analysisid.dto.ts, post-cat-analyses-analysisid-cancel.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/cat-analyses | 가드 M, A, S
// 도감 사진 1장 + 해시 + 현장인증 → AI 분석 시작 (1시간 유효)
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
export {};
