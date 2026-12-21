// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 개발·테스트 환경인지 확인
// 📍 이 파일: apps/server/src/common/guards/dev-only.ts
// 🔨 상태: 구현(2026-12-20) — 예전 `dev-user.ts`에서 개발용 헤더(`x-dev-user-id`)·임시 사용자(`DEV_USER`)를 지우고 이 함수만 남겼어요.
// 🔗 협력 및 연결 — login-as/login-as.service.ts, admin/login-as/login-as.service.ts.
// 📚 근거 — 01 §6.1(개발용 로그인 우회는 운영에서 비활성화).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    "지금 개발(development)이나 테스트(test) 환경인가?"만 알려줘요. 개발용 로그인 우회(`login-as`)가
//    운영에서는 동작하지 않게 하는 마지막 안전장치예요(모듈 등록도 운영에서는 빼요 — app.module.ts).
//
// ⚠️ 가드(AuthGuard 등)는 더 이상 이 함수를 쓰지 않아요. 개발 중에도 진짜 쿠키 검사를 해요.
//    로그인이 필요한 API를 시험하려면 `POST /api/v1/dev/login-as`로 쿠키를 먼저 받아요.

export function isDevLoginAllowed(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
}
