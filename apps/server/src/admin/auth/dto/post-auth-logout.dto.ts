// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/auth/dto/post-auth-logout.dto.ts
// 🔨 상태: 구현(2026-12-23) — 본문이 없는 API라 DTO 없음.
// 🔗 협력 및 연결 — get-auth-me.dto.ts, post-auth-login.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/admin/v1/auth/logout | 가드 Adm | 로그아웃
// 요청 본문도 응답 본문도 없어요(204). 어드민 쿠키만 지워서 DTO가 필요 없어요.
export {};
