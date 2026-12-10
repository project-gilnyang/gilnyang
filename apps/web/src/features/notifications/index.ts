// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/notifications/index.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.5 알림 — `NotificationService` · 알림함 (`MY9`, `MY9-2`, `MY10`) / `NotificationService` (A가 만들어 모두가 호출)
//
// 알림 저장 및 웹 푸시; 커밋 후 한 번만; 공지는 푸시만 별도 함수.
// GET /api/v1/notifications | 가드 M, A, S | 활동 알림 (커서 무한 스크롤)
// PATCH /api/v1/notifications/:id/read | 가드 M, A, S | 한 건 읽음
// GET /api/v1/notifications/unread-count | 가드 M, A, S | 빨간 점 (활동 + 공지)
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export {};
