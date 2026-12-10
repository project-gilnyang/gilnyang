// ══════════════════════════════════════════════════════════════
// 👤 담당: C — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/map/hooks/useMap.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 고양이 핀 최대 300 + truncated; B publicFilter 사용. 밥자리 핀은 nearby API만.
// GET /api/v1/map/pins | 가드 M, oA | **고양이 핀만** (화면 범위, `caredOnly`, 최대 300 + `truncated`). B `publicFilter`로 정지 · 숨김 · 삭제 제외
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export {};
