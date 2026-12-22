// 담당 E · 표 형태만 제공한다. 행과 열, 페이지 조회는 앱에서 구성한다.
import type { ReactNode } from 'react';

import * as styles from './AdminTable.css';

export interface AdminTableProps {
  caption: string;
  head: ReactNode;
  children: ReactNode;
  busy?: boolean;
  footer?: ReactNode;
  className?: string;
}

export function AdminTable({ caption, head, children, busy, footer, className }: AdminTableProps) {
  return (
    <div className={className}>
      <div className={styles.frame}>
        <table className={styles.table} aria-busy={busy}>
          <caption className={styles.caption}>{caption}</caption>
          <thead>{head}</thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
