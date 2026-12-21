// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 페이지 (㉜ ~ ㉝)
// 📍 이 파일: apps/web/src/app/(app)/cats/new/page.tsx
// 🔨 상태: ㉜ ~ ㉜-4 구현(CatRegisterClient). ㉝ · ㊺는 다음 단계.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 02 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Bria 배경 제거 결정 반영. 1시간 유효; Cron ④ 매시간 미사용 이미지 먼저 삭제 후 DB 삭제.
// POST /api/v1/cat-analyses | 가드 M, A, S | 도감 사진 1장 + 현장인증 + 촬영 월(선택, 1~12) → AI 분석 시작 (해시는 서버 계산, 1시간 유효, 파일 필드 `file`, 20MB 초과 `413`)
// GET /api/v1/cat-analyses/:analysisId | 가드 M, A | 진행 상태 · 결과 (폴링)
// POST /api/v1/cat-analyses/:analysisId/cancel | 가드 M, A | `취소하고 돌아가기`
// 화면: ㉜~㉝ · ㊺ 도감 등록 (새로고침하면 ㉜부터)
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
import { CatRegisterClient } from './CatRegisterClient';

export default function Page() {
  return <CatRegisterClient />;
}
