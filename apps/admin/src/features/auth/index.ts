// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공개 export 진입점
// 📍 이 파일: apps/admin/src/features/auth/index.ts
// 🔨 상태: 구현(2026-12-23) — 어드민 로그인 `A1`
// 🔗 협력 및 연결 — components/AdminLoginPage.tsx, constants.ts, app/login/page.tsx
// 📚 근거 — 01 §7.1(어드민 로그인 `A1` · `adminAuthGuard`), 06 §8.2
//
// 어드민 담당 화면: A1 — 관리자 로그인
// 쿠키 httpOnly; 어드민 access 8시간, refresh 없음(만료되면 다시 로그인). 토큰에는 ID만. 우회 로그인은 운영에서 비활성화.
// POST /api/admin/v1/auth/login | 가드 요청 제한 | 로그인 (`이메일 또는 비밀번호가 맞지 않아요.`)
// POST /api/admin/v1/auth/logout | 가드 Adm | 로그아웃
// GET /api/admin/v1/auth/me | 가드 Adm | `Account` 이메일
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export { AdminLoginPage } from './components/AdminLoginPage';
export { ADMIN_LOGIN_PATH, LOGIN_REQUIRED_MESSAGE } from './constants';
