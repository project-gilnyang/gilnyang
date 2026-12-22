// 담당 E · 정책 05 §6.7. A1 로그인은 (console) 밖에 둔다.
import type { ReactNode } from 'react';

import { AdminShellNavigation } from '@/components/AdminShellNavigation';

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return <AdminShellNavigation>{children}</AdminShellNavigation>;
}
