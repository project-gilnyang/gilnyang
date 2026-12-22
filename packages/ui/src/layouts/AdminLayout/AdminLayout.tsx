// 담당 E · 정책 05 §3.2, §6.7. 로그인 밖의 (console) 레이아웃에서 한 번만 사용한다.
import type { ReactNode } from 'react';
import clsx from 'clsx';

import * as styles from './AdminLayout.css';

export interface AdminLayoutProps {
  sidebar: ReactNode;
  children: ReactNode;
  className?: string;
}

export function AdminLayout({ sidebar, children, className }: AdminLayoutProps) {
  return (
    <div className={clsx(styles.root, className)}>
      {sidebar}
      <main className={styles.main}>{children}</main>
    </div>
  );
}
