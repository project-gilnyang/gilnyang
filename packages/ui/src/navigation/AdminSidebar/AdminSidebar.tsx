// 담당 E · 정책 05 §6.7. 메뉴 주소와 현재 위치는 어드민 앱에서 결정한다.
import type { ReactNode } from 'react';
import clsx from 'clsx';

import * as styles from './AdminSidebar.css';

export type AdminMenuId =
  'guardianApplications' | 'users' | 'contents' | 'inviteCodes' | 'notices' | 'maintenance';

export interface AdminMenuItem {
  id: AdminMenuId;
  label: string;
  href: string;
}

export interface AdminSidebarLinkProps {
  href: string;
  className: string;
  'aria-current'?: 'page' | 'location';
  children: ReactNode;
}

export interface AdminSidebarProps {
  items: readonly AdminMenuItem[];
  activeItem: AdminMenuId | null;
  account: ReactNode;
  renderLink?: (props: AdminSidebarLinkProps) => ReactNode;
  className?: string;
}

export function AdminSidebar({
  items,
  activeItem,
  account,
  renderLink,
  className,
}: AdminSidebarProps) {
  return (
    <aside className={clsx(styles.sidebar, className)}>
      <div className={styles.scroll}>
        <div className={styles.logo}>
          길냥 <span className={styles.badge}>어드민</span>
        </div>
        <nav aria-label="어드민 메뉴">
          <ul className={styles.menu}>
            {items.map(({ id, label, href }) => {
              const props: AdminSidebarLinkProps = {
                href,
                className: styles.link,
                'aria-current': id === activeItem ? 'location' : undefined,
                children: label,
              };
              return <li key={id}>{renderLink ? renderLink(props) : <a {...props} />}</li>;
            })}
          </ul>
        </nav>
      </div>
      {account}
    </aside>
  );
}
