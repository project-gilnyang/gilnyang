// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/neighborhoods/index.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.12 동네 검색 `NeighborhoodSearch` (1~3주차에 먼저 — D가 기다림)
//
// 동네 1~2곳, 변경 14일 제한, 중심 반경 3km; PostGIS 사용.
// GET /api/v1/neighborhoods/search | 가드 M, A, S | 법정동 검색 (위저드 · 마이 공용)
// GET /api/v1/me/neighborhoods | 가드 M, A, G, S | 활동 동네
// POST /api/v1/me/neighborhoods | 가드 M, A, G, S | 동네 2 추가 (+14일)
// PATCH /api/v1/me/neighborhoods/:slot | 가드 M, A, G, S | 동네 바꾸기 (14일 안이면 `400`)
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export { NeighborhoodsPage } from './components/NeighborhoodsPage';
export { NeighborhoodEditPage } from './components/NeighborhoodEditPage';
