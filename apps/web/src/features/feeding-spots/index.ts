// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/feeding-spots/index.ts
// 🔨 상태: 밥자리 상세(⑥~⑩-2 · ㉞, 2026-12-24) · 등록(㊷ · ㊸, 2026-12-28) export. 삭제(⑥-1~⑥-3, 2026-12-28)는 상세 안에서. 수정(㊹ · ㊹-1, 2026-12-28) export.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// nearby 먼저 등록. PostGIS 3km 검증; 이웃 응답 주소 제외; 삭제 시 D 함수 호출.
// GET /api/v1/feeding-spots/nearby | 가드 M, A, G, S | 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)
// POST /api/v1/feeding-spots | 가드 M, A, G, S | 등록 (사진 1~3 · 별칭 ≤20 · 메모 ≤200 · 서버 3km 검증)
// GET /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 상세 + `view`(D `getSpotSosView`). 이웃 응답에 `address` 없음
// PATCH /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 수정 (활성 SOS면 위치 변경 `400`)
// DELETE /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 삭제 (쿼리 `expectedSosStatus=NONE\|OPEN\|ACCEPTED` → `409`, D 함수로 SOS 마감 · 오늘 기록 정리)
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export { SpotDetailPage } from './components/SpotDetailPage';
export { SpotCreatePage } from './components/SpotCreatePage';
export { SpotEditPage } from './components/SpotEditPage';
