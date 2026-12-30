// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/users/index.ts
// 🔨 상태: 구현(2026-12-29) — MY 홈(`MY1`~`MY4`) · 로그아웃(`MY12`) · 탈퇴(`MY13`) · 프로필 수정(`MY5`~`MY6`).
// 🔗 협력 및 연결 — app/(app)/(tabs)/me/page.tsx와 개발용 미리보기가 불러요.
// 📚 근거 — 00 공통, 01 담당 정책(§6.4 · §6.7), 06 API, 07 기술
//
// DELETE /api/v1/users/me | 가드 M, A, S | 탈퇴 (익명화 · 14일 해시 · B · C · D · E 함수 호출)
// GET /api/v1/me | 가드 M, A, S | 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// PATCH /api/v1/me/profile | 가드 M, A, S | 닉네임 2~10자 · 사진. 중복 · 금칙어 → `MY6`
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
export { UsersPage } from './components/UsersPage';
export { ProfileEditPage } from './components/ProfileEditPage';
export { ProfileEditForm, type ProfileEditFormProps } from './components/ProfileEditForm';
export type { ProfileSaveResult } from './hooks/useProfileEdit';
export { MyHomeView, type MyHomeStatus, type MyHomeViewProps } from './components/MyHomeView';
export { LogoutModal, WithdrawModal } from './components/AccountModals';
export type { MyHomeUser } from './my-home';
