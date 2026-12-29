// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/(tabs)/me/page.tsx
// 🔨 상태: 구현(2026-12-29) — MY 홈 `MY1`~`MY4` + 로그아웃 확인 `MY12` · 탈퇴 확인 `MY13`.
// 🔗 협력 및 연결 — features/users의 UsersPage가 API 연결과 화면을 맡고, 하단 탭바는 (tabs)/layout.tsx가 그려요.
// 📚 근거 — 정책 01 §6.4 · §6.7
//
// DELETE /api/v1/users/me | 가드 M, A, S | 탈퇴 (익명화 · 14일 해시 · B · C · D · E 함수 호출)
// GET /api/v1/me | 가드 M, A, S | 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// 화면: MY1~MY4 마이 홈, MY12 로그아웃 · MY13 탈퇴 확인 모달
import type { Metadata } from 'next';

import { UsersPage } from '@/features/users';

export const metadata: Metadata = { title: 'MY' };

export default function Page() {
  return <UsersPage />;
}
