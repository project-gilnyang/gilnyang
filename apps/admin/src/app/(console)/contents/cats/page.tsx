// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/admin/src/app/(console)/contents/cats/page.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A6 — 콘텐츠 관리
// B/C setHidden 호출; 밥자리 숨김은 D SOS 마감; 작성자 알림 커밋 후.
// GET /api/admin/v1/contents/:type | 가드 Adm | 콘텐츠 목록 (`cats` · `feeding-spots`, `전체 N건`)
// GET /api/admin/v1/contents/:type/:id | 가드 Adm | 상세 (`A6-3` 주소 · 지도 바로 표시)
// POST /api/admin/v1/contents/:type/:id/hide | 가드 Adm | 숨김 (B · C `setHidden` · 밥자리면 D `closeActiveBySpot` · 작성자 알림)
// POST /api/admin/v1/contents/:type/:id/unhide | 가드 Adm | 숨김 해제 (모달 없음)
// 화면: A6 냥이 카드 목록, A6-7 빈 목록 (밥자리 탭은 ../feeding-spots)
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
export default function Page() {
  return null;
}
