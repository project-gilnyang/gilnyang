// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/feeding-sos/[sosId]/page.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.11 SOS 상세를 볼 수 있는 사람 (`GET /feeding-sos/:id`)
//
// 활성 SOS 밥자리당 1개; 원자 수락 및 409; Cron ①② 5분마다; KST 자정 API에서도 검증.
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S | SOS 작성 (밥자리당 활성 1개 · 오늘~다음 주 일요일 · 지난 시간대 `400` · 3km 이웃 알림)
// GET /api/v1/feeding-sos/:sosId | 가드 M, A, G, S | 상세 (`canView` + 수락자 예외, `㊱` · `㊱-1` · `㉟`)
// POST /api/v1/feeding-sos/:sosId/close | 가드 M, A, G, S | 요청자 마감 (`expectedStatus` → `409`)
// POST /api/v1/feeding-sos/:sosId/accept | 가드 M, A, G, S | 수락 (원자 UPDATE, 남이 먼저면 `409` → `㉑`)
// POST /api/v1/feeding-sos/:sosId/give-up | 가드 M, A, G, S | 포기 → `OPEN` (자정 전)
// POST /api/v1/feeding-sos/:sosId/complete | 가드 M, A, G, S | 완료 → 이웃 급식 기록 + C `changeFeedCount` (자정 전)
// POST /api/v1/feeding-sos/:sosId/cancel-complete | 가드 M, A, G, S | 완료 취소 (자정 전 · 새 SOS 있으면 `⑳-2`)
// 화면: ⑰~㉑ · ㊱ · ⑦-1 · ⑧-2 SOS 상세
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
export default function Page() {
  return null;
}
