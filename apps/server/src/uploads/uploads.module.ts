// ══════════════════════════════════════════════════════════════
// 👤 담당: B — NestJS DI 연결
// 📍 이 파일: apps/server/src/uploads/uploads.module.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — uploads.controller.ts, uploads.repository.ts, uploads.service.spec.ts, uploads.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// 원본 20MB, 긴 변 약 2048px, EXIF 제거, HEIC 변환; 비공개 키 저장 및 권한 확인 후 5분 서명 URL.
// POST /api/v1/uploads/images | 가드 M, A, S | **공용 업로드**: 프로필 · 승급 B 증빙 · 밥자리 사진 → EXIF 제거 → 비공개 버킷 → S3 키
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `CatService.publicFilter()` | 남에게 보여도 되는 카드 조건 | — | C 지도 핀
// `CatService.setHidden(tx, catId, hidden, adminId)` | 냥이 카드 운영자 숨김 | 없음 (작성자 알림은 C `A6`) | C `A6`
// `CareService.removeAllByUser(tx, userId)` | 탈퇴자의 안부 챙기기 삭제 + 카드별 수 -1 | 없음 | A 탈퇴
// `ImageUrlService.sign(key)` | 비공개 이미지 5분 서명 URL | — | A · C · D · E
export {};
