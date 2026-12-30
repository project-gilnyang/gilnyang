// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 라우팅 페이지
// 📍 이 파일: apps/web/src/app/(app)/me/profile/page.tsx
// 🔨 상태: 구현(2026-12-29) — 프로필 수정 `MY5`~`MY6`. 하단 탭바는 없어요(탭 그룹 밖).
// 🔗 협력 및 연결 — features/users의 ProfileEditPage가 API 연결과 화면을 맡아요.
// 📚 근거 — 정책 01 §6.4
//
// GET /api/v1/me | 가드 M, A, S | 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// PATCH /api/v1/me/profile | 가드 M, A, S | 닉네임 2~10자 · 사진. 중복 · 금칙어 → `MY6`
// 화면: MY5 · MY6 프로필 수정
import type { Metadata } from 'next';

import { ProfileEditPage } from '@/features/users';

export const metadata: Metadata = { title: '프로필 수정' };

export default function Page() {
  return <ProfileEditPage />;
}
