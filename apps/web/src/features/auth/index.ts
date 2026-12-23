// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/auth/index.ts
// 🔨 상태: 로그인 화면(AuthPage)만 export(2026-12-22). 나머지는 미구현.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// 쿠키 httpOnly; access 30분, refresh 14일·최대 90일. 토큰에는 ID만. 우회 로그인은 운영에서 비활성화.
// POST /api/v1/auth/oauth/:provider | 가드 M | 카카오 · 네이버 로그인/가입. 14일 재가입 차단 `⓪-2`, 정지 `403`, 신규 자동 닉네임, `returnTo`(위저드 Step 0만)
// POST /api/v1/auth/refresh | 가드 M | refresh 쿠키 → 서명 · 90일 상한 · `status = ACTIVE` 확인 → 새 쿠키 2개. 정지면 `403 USER_SUSPENDED`(쿠키 유지), 그 밖의 실패 `401` + 쿠키 삭제
// POST /api/v1/auth/logout | 가드 M, A | 쿠키 2개 삭제 + 이 브라우저 웹 푸시 구독 삭제
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export { AuthPage } from './components/AuthPage';
