// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 사이드바 화면 공통 레이아웃
// 📍 이 파일: apps/admin/src/app/(console)/layout.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 로그인을 제외한 어드민 화면에 적용. packages/ui의 AdminLayout을 여기에 연결. 폴더 이름 (console)은 URL에 나타나지 않음.
// 사이드바 순서: 승급 심사 · 사용자 · 콘텐츠(/contents/cats) · 초대 코드 · 공지 · 서비스 점검.
import type { ReactNode } from 'react';

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return children;
}
