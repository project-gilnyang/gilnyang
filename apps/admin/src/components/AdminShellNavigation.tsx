'use client';

// 담당 E · TabBarNavigation과 같은 방식으로 클라이언트 경계 안에서 Next 링크를 주입한다.
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { AdminLayout, AdminSidebar } from '@gilnyang/ui';

import { AdminAccountContainer } from './AdminAccountContainer';
import { adminMenuItems, getActiveAdminMenu } from './admin-menu';

export function AdminShellNavigation({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <AdminLayout
      sidebar={
        <AdminSidebar
          items={adminMenuItems}
          activeItem={getActiveAdminMenu(pathname)}
          account={<AdminAccountContainer />}
          renderLink={(props) => <Link {...props} />}
        />
      }
    >
      {children}
    </AdminLayout>
  );
}
