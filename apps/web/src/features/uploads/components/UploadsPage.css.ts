// ══════════════════════════════════════════════════════════════
// 👤 담당: B — vanilla-extract 스타일
// 📍 이 파일: apps/web/src/features/uploads/components/UploadsPage.css.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — UploadsPage.tsx. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 원본 20MB, 긴 변 약 2048px, EXIF 제거, HEIC 변환; 비공개 키 저장 및 권한 확인 후 5분 서명 URL.
// POST /api/v1/uploads/images | 가드 M, A, S | **공용 업로드**: 프로필 · 승급 B 증빙 · 밥자리 사진(`purpose` 선택, 파일 필드 `file`, 20MB 초과 `413`) → EXIF 제거 → 비공개 버킷 → S3 키
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export {};
