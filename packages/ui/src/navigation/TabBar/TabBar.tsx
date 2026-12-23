// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 하단 네비게이션
// 📍 이 파일: packages/ui/src/navigation/TabBar/TabBar.tsx
// 🔨 상태: 표시 컴포넌트 구현. 라우트·알림 연결은 앱에서 담당.
// 🔗 협력 및 연결 — TabBar.css.ts, index.ts, apps/web/src/app/(app)/(tabs)/layout.tsx
// 📚 근거 — 정책 00 §4.2, 정책 05 §3.2, 정책 07 §4.5, Figma 999:810.
// ══════════════════════════════════════════════════════════════
import { Fragment, type ReactNode } from 'react';

import clsx from 'clsx';

import * as styles from './TabBar.css';

/** 하단 메뉴의 고정 ID입니다. */
export type TabBarItemId = 'home' | 'care' | 'my';

/** 메뉴별 이동 주소와 상태별 아이콘입니다. */
export interface TabBarItem {
  /** 메뉴가 열 주소입니다. */
  href: string;
  /** 비활성 상태 아이콘입니다. 장식 요소로 처리됩니다. */
  icon: ReactNode;
  /** 활성 상태 아이콘입니다. 생략하면 `icon`을 재사용합니다. */
  activeIcon?: ReactNode;
}

/** 앱의 링크 컴포넌트(예: Next.js `Link`)로 바꿀 때 전달되는 속성입니다. */
export interface TabBarLinkProps {
  href: string;
  className: string;
  'aria-current'?: 'page';
  children: ReactNode;
}

/**
 * 세 메뉴를 표시하는 controlled 하단 네비게이션입니다.
 * 라우팅, 인증, 미확인 알림 조회는 부모가 처리합니다.
 */
export interface TabBarProps {
  /** 현재 선택된 메뉴입니다. */
  activeItem: TabBarItemId;
  /** 각 메뉴의 href와 아이콘을 제공합니다. */
  items: Record<TabBarItemId, TabBarItem>;
  /** MY에 미확인 알림 점과 보조 기술 안내를 표시합니다. 기본값은 `false`입니다. */
  hasUnreadNotification?: boolean;
  /** nav 요소의 접근성 이름입니다. 기본값은 `주요 메뉴`입니다. */
  ariaLabel?: string;
  /** 기본 앵커를 앱 링크로 대체합니다. Next.js에서는 `Link`를 연결할 수 있습니다. */
  renderLink?: (props: TabBarLinkProps) => ReactNode;
  /** 네비게이션에 추가할 CSS 클래스를 지정합니다. */
  className?: string;
}

const labels: Record<TabBarItemId, string> = {
  home: '홈',
  care: '안부·돌봄',
  my: 'MY',
};

/**
 * 균등한 세 칸으로 홈, 안부·돌봄, MY 메뉴를 렌더링합니다.
 * 실제 화면 고정, safe area, 콘텐츠 하단 여백은 앱 레이아웃에서 처리합니다.
 *
 * @example
 * ```tsx
 * <TabBar
 *   activeItem="home"
 *   items={{
 *     home: { href: '/', icon: <HomeSolid /> },
 *     care: { href: '/cats', icon: <SparklesSolid /> },
 *     my: { href: '/me', icon: <UserSolid /> },
 *   }}
 *   hasUnreadNotification={hasUnread}
 * />
 * ```
 * Next.js 링크를 쓰려면 `renderLink={(props) => <Link {...props} />}`를 전달하세요.
 */
export function TabBar({
  activeItem,
  items,
  hasUnreadNotification = false,
  ariaLabel = '주요 메뉴',
  renderLink,
  className,
}: TabBarProps) {
  const renderAnchor = renderLink ?? ((props: TabBarLinkProps) => <a {...props} />);

  return (
    <nav className={clsx(styles.root, className)} aria-label={ariaLabel}>
      {(Object.keys(labels) as TabBarItemId[]).map((id) => {
        const isActive = activeItem === id;
        const item = items[id];
        const icon = isActive ? (item.activeIcon ?? item.icon) : item.icon;
        const showNotification = id === 'my' && hasUnreadNotification;

        return (
          <Fragment key={id}>
            {renderAnchor({
              href: item.href,
              className: clsx(styles.item, isActive ? styles.activeItem : styles.inactiveItem),
              ...(isActive ? { 'aria-current': 'page' as const } : {}),
              children: (
                <>
                  <span className={styles.icon} aria-hidden="true">
                    {icon}
                    {showNotification && <span className={styles.notificationDot} />}
                  </span>
                  <span
                    className={clsx(
                      styles.label,
                      isActive ? styles.activeLabel : styles.inactiveLabel,
                    )}
                  >
                    {labels[id]}
                  </span>
                  {showNotification && (
                    <span className={styles.visuallyHidden}>읽지 않은 알림이 있습니다.</span>
                  )}
                </>
              ),
            })}
          </Fragment>
        );
      })}
    </nav>
  );
}
