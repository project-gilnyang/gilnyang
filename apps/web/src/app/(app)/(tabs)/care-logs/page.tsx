// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/(tabs)/care-logs/page.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 하루 밥자리당 기록 1개; KST DATE; SOS_NEIGHBOR 직접 해제 금지; 메모 0자는 삭제.
// GET /api/v1/care-logs/calendar | 가드 M, A, G, S | 달력 범위 + 주황 점 날짜
// GET /api/v1/care-logs?date= | 가드 M, A, G, S | 그날 밥자리 · 급식 상태 · 메모 · `hasEverCreatedSpot`
// POST /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 기록 (`targetDate` ≠ 오늘이면 `400`)
// DELETE /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 해제 (`SOS_NEIGHBOR`는 불가)
// PUT /api/v1/feeding-spots/:spotId/care-memo | 가드 M, A, G, S | 오늘 메모 저장 · 수정 · 0자 삭제
// 화면: ㉔ · ㊲~㊶ 돌봄 탭
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
export default function Page() {
  return null;
}
