// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책
// 📍 이 파일: apps/server/src/cats/cats.service.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.module.ts, cats.repository.ts, cats.service.spec.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 3.5 `cats` · `cat_cares`는 B만 써요 / 5.4 `cats` — 도감 카드 / 6.7 도감 발급 (`POST /cats`) · 레어 판정 / 6.9 카드 수정 (`㉝-1`, `PATCH /cats/:catId`)
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// cared 정적 경로 먼저 등록. 숨김·삭제·정지 필터; 도감 번호는 A 함수로 원자 증가.
// POST /api/v1/cats | 가드 M, A, S | 발급 (분석 작업 1회 소비 · 도감 번호 · 레어 · 응급 알림)
// PATCH /api/v1/cats/:catId | 가드 M, A, S | 내 카드 수정 (사진 · 응급 · 레어 제외)
// GET /api/v1/cats/cared | 가드 M, A, S | 안부 탭 (`sort=latest\|oldest`, 숨김 배지 포함)
// GET /api/v1/cats/:catId | 가드 M, oA | 상세. SEO 서버 렌더링(비로그인) + 브라우저 재조회(개인화). 숨김은 작성자만
// DELETE /api/v1/cats/:catId | 가드 M, A, S | 내 카드 소프트 삭제
// POST /api/v1/cats/:catId/care | 가드 M, A, S | 안부 챙기기 + `care_count + 1`
// DELETE /api/v1/cats/:catId/care | 가드 M, A, S | 해제 + `care_count - 1`
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `CatService.publicFilter()` | 남에게 보여도 되는 카드 조건 | — | C 지도 핀
// `CatService.setHidden(tx, catId, hidden, adminId)` | 냥이 카드 운영자 숨김 | 없음 (작성자 알림은 C `A6`) | C `A6`
// `CareService.removeAllByUser(tx, userId)` | 탈퇴자의 안부 챙기기 삭제 + 카드별 수 -1 | 없음 | A 탈퇴
// `ImageUrlService.sign(key)` | 비공개 이미지 5분 서명 URL | — | A · C · D · E
export {};
