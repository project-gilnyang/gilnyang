// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.service.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cat-analyses.controller.ts, cat-analyses.module.ts, cat-analyses.repository.ts, cat-analyses.scheduler.ts, cat-analyses.service.spec.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// Bria 배경 제거 결정 반영. 1시간 유효; Cron ④ 매시간 미사용 이미지 먼저 삭제 후 DB 삭제.
// POST /api/v1/cat-analyses | 가드 M, A, S | 도감 사진 1장 + 해시 + 현장인증 → AI 분석 시작 (1시간 유효)
// GET /api/v1/cat-analyses/:analysisId | 가드 M, A | 진행 상태 · 결과 (폴링)
// POST /api/v1/cat-analyses/:analysisId/cancel | 가드 M, A | `취소하고 돌아가기`
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `CatService.publicFilter()` | 남에게 보여도 되는 카드 조건 | — | C 지도 핀
// `CatService.setHidden(tx, catId, hidden, adminId)` | 냥이 카드 운영자 숨김 | 없음 (작성자 알림은 C `A6`) | C `A6`
// `CareService.removeAllByUser(tx, userId)` | 탈퇴자의 안부 챙기기 삭제 + 카드별 수 -1 | 없음 | A 탈퇴
// `ImageUrlService.sign(key)` | 비공개 이미지 5분 서명 URL | — | A · C · D · E
export {};
