// ══════════════════════════════════════════════════════════════
// 👤 담당: E — web 하단 탭 라우팅 연결
// 📍 이 파일: apps/web/src/components/TabBarNavigation.tsx
// 🔨 상태: pathname에 따른 활성 탭·Next Link·목록 하단 공간 연결.
// 🔗 협력 및 연결 — (app)/(tabs)/layout.tsx, packages/ui TabBar.
// 📚 근거 — 정책 00 §4.2, 정책 05 §3.2, 정책 07 §4.5.
// ══════════════════════════════════════════════════════════════
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { TabBar, type TabBarItemId } from '@gilnyang/ui';
import { HomeIcon, SparklesIcon, UserIcon } from '@heroicons/react/24/solid';

import { useHasUnreadNotification } from '@/features/notifications';

import * as styles from './TabBarNavigation.css';

/** B·D 협의에 따라 안부·돌봄 메뉴의 href와 활성 경로를 여기서 조정한다. */
const TAB_ROUTES: Record<TabBarItemId, { href: string; activePaths: string[] }> = {
  home: { href: '/', activePaths: ['/'] },
  care: { href: '/cats', activePaths: ['/cats', '/care-logs'] },
  my: { href: '/me', activePaths: ['/me'] },
};

function normalizePathname(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, '');
  return normalized || '/';
}

function findActiveItem(pathname: string): TabBarItemId | undefined {
  const currentPath = normalizePathname(pathname);

  return (Object.keys(TAB_ROUTES) as TabBarItemId[]).find((id) =>
    TAB_ROUTES[id].activePaths.includes(currentPath),
  );
}

export function TabBarNavigation() {
  const pathname = usePathname();
  const activeItem = findActiveItem(pathname);
  // 훅은 조건문보다 먼저 불러야 해요. 안 읽은 알림(활동 + 공지)이 있으면 MY 탭에 빨간 점이 떠요.
  const hasUnread = useHasUnreadNotification(activeItem !== undefined);

  if (!activeItem) return null;

  return (
    <>
      {activeItem !== 'home' && <div className={styles.listContentSpacer} aria-hidden="true" />}
      <div className={styles.dock}>
        <TabBar
          activeItem={activeItem}
          items={{
            home: { href: TAB_ROUTES.home.href, icon: <HomeIcon /> },
            care: { href: TAB_ROUTES.care.href, icon: <SparklesIcon /> },
            my: { href: TAB_ROUTES.my.href, icon: <UserIcon /> },
          }}
          hasUnreadNotification={hasUnread}
          renderLink={(props) => <Link {...props} />}
          className={styles.bar}
        />
      </div>
    </>
  );
}
