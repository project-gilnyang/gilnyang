// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 하단 탭 화면 공통 레이아웃
// 📍 이 파일: apps/web/src/app/(tabs)/layout.tsx
// 🔨 상태: 탭 화면 임시 AppLayout 및 공통 TabBar 연결.
// 🔗 협력 및 연결 — packages/ui AppLayout·TabBar, components/TabBarNavigation.tsx.
// 📚 근거 — 정책 00 §4.2, 정책 05 §3.2, 정책 07 §4.5.
// TODO: 전체 사용자 화면 공통 레이아웃 연결 후 이곳의 중복 AppLayout을 제거한다.
import type { ReactNode } from 'react';

import { AppLayout } from '@gilnyang/ui';

import { TabBarNavigation } from '@/components/TabBarNavigation';

export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <AppLayout>
      {children}
      <TabBarNavigation />
    </AppLayout>
  );
}
