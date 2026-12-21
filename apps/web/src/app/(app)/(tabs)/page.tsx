// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 홈 지도 또는 어드민 홈
// 📍 이 파일: apps/web/src/app/(app)/(tabs)/page.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — layout.tsx. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 07 기술 스택 및 00 공통 화면 규칙 확인.
// 고양이 핀 최대 300 + truncated; B publicFilter 사용. 밥자리 핀은 nearby API만.
// GET /api/v1/map/pins | 가드 M, oA | **고양이 핀만** (화면 범위, `caredOnly`, 최대 300 + `truncated`). B `publicFilter`로 정지 · 숨김 · 삭제 제외
// GET /api/v1/feeding-spots/nearby | 가드 M, A, G, S | 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)
// 화면: ①~③ 홈 지도, ④ 고양이 카드 오버레이(B의 cat-card)
// 임시: 배포 확인용 최소 구현이에요. 담당자가 실제 구현으로 교체해 주세요.
export default function Page() {
  return <main>준비중</main>;
}
