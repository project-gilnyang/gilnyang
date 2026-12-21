// 👤 담당: E — 사용자 화면 공통 레이아웃
// 📍 이 파일: apps/web/src/app/(app)/layout.tsx
import type { ReactNode } from 'react';

import { AppLayout } from '@gilnyang/ui';

export default function UserLayout({ children }: { children: ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
