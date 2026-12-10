// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 요청·응답 DTO
// 📍 이 파일: apps/server/src/uploads/dto/post-uploads-images.dto.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/uploads/images | 가드 M, A, S
// **공용 업로드**: 프로필 · 승급 B 증빙 · 밥자리 사진 → EXIF 제거 → 비공개 버킷 → S3 키
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.
export {};
