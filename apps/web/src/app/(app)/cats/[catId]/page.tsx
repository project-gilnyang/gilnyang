// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/cats/[catId]/page.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 서버 렌더링 + 검색 노출 허용 대상. 공유 이미지 opengraph-image.tsx는 같은 폴더에 B가 구현할 때 추가.
// GET /api/v1/cats/:catId | 가드 M, oA | 상세. SEO 서버 렌더링(비로그인) + 브라우저 재조회(개인화). 숨김은 작성자만
// DELETE /api/v1/cats/:catId | 가드 M, A, S | 내 카드 소프트 삭제
// POST /api/v1/cats/:catId/care | 가드 M, A, S | 안부 챙기기 + `care_count + 1`
// DELETE /api/v1/cats/:catId/care | 가드 M, A, S | 해제 + `care_count - 1`
// 화면: ⑤ 고양이 상세 (⑤-A 타인 글 · ⑤-B 내가 쓴 글)
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
export default function Page() {
  return null;
}
