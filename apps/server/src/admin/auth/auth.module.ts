// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/admin/auth/auth.module.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — auth.controller.ts, auth.repository.ts, auth.service.spec.ts, auth.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// 어드민 담당 화면: A1 — 관리자 로그인
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// 쿠키 httpOnly; 어드민 access 8시간, refresh 없음(만료되면 다시 로그인). 토큰에는 ID만. 우회 로그인은 운영에서 비활성화.
// POST /api/admin/v1/auth/login | 가드 요청 제한 | 로그인 (`이메일 또는 비밀번호가 맞지 않아요.`)
// POST /api/admin/v1/auth/logout | 가드 Adm | 로그아웃
// GET /api/admin/v1/auth/me | 가드 Adm | `Account` 이메일
export {};
