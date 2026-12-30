// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/admin/src/app/login/page.tsx
// 🔨 상태: 구현(2026-12-23) — Figma `A1 로그인` 644:686
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// 어드민 로그인 `A1` — 화면은 features/auth의 AdminLoginPage가 그려요(페이지는 조합만 해요).
// 로그인·로그아웃·내 정보 API는 서버 `admin/auth`(POST /auth/login · POST /auth/logout · GET /auth/me)예요.
// `(console)` 그룹 밖이라 어드민 셸(사이드바)이 붙지 않아요. 점검 중에도 어드민은 동작해요(01 §7).
import type { Metadata } from 'next';

import { AdminLoginPage } from '@/features/auth';

export const metadata: Metadata = { title: '어드민 로그인' };

export default function Page() {
  return <AdminLoginPage />;
}
