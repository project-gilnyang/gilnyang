// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 하단 탭 화면 공통 레이아웃
// 📍 이 파일: apps/web/src/app/(tabs)/layout.tsx
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 홈 · 안부/돌봄 · MY에만 적용. packages/ui의 TabBar를 여기에 연결. 폴더 이름 (tabs)는 URL에 나타나지 않음.
import type { ReactNode } from 'react';

export default function TabsLayout({ children }: { children: ReactNode }) {
  return children;
}
