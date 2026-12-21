// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/feeding-spots/[spotId]/edit/page.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 상세 + `view`(D `getSpotSosView`). 이웃 응답에 `address` 없음
// PATCH /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 수정 (활성 SOS면 위치 변경 `400`)
// 화면: ㊹ 밥자리 수정 (㊹-1 SOS 진행 중 위치 잠금)
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
export default function Page() {
  return null;
}
