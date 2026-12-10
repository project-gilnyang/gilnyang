// ══════════════════════════════════════════════════════════════
// 👤 담당: C — NestJS DI 연결
// 📍 이 파일: apps/server/src/admin/contents/contents.module.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — contents.controller.ts, contents.service.spec.ts, contents.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 담당 화면: A6 — 콘텐츠 관리
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// B/C setHidden 호출; 밥자리 숨김은 D SOS 마감; 작성자 알림 커밋 후.
// GET /api/admin/v1/contents/:type | 가드 Adm | 콘텐츠 목록 (`cats` · `feeding-spots`, `전체 N건`)
// GET /api/admin/v1/contents/:type/:id | 가드 Adm | 상세 (`A6-3` 주소 · 지도 바로 표시)
// POST /api/admin/v1/contents/:type/:id/hide | 가드 Adm | 숨김 (B · C `setHidden` · 밥자리면 D `closeActiveBySpot` · 작성자 알림)
// POST /api/admin/v1/contents/:type/:id/unhide | 가드 Adm | 숨김 해제 (모달 없음)
export {};
