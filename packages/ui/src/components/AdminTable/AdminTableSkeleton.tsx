import clsx from 'clsx';

import * as styles from './AdminTable.css';

export interface AdminTableSkeletonProps {
  columnCount: number;
  rowCount?: number;
  className?: string;
}

/** 로딩 안내만 낭독하고 아직 데이터가 없는 표 모양은 숨긴다. */
export function AdminTableSkeleton({
  columnCount,
  rowCount = 10,
  className,
}: AdminTableSkeletonProps) {
  const columns = Array.from({ length: columnCount }, (_, i) => `column-${i}`);
  const rows = Array.from({ length: rowCount }, (_, i) => `row-${i}`);

  return (
    <div className={clsx(styles.frame, className)}>
      <span role="status" className={styles.caption}>
        목록을 불러오는 중입니다.
      </span>
      <table className={styles.table} aria-hidden="true" aria-busy="true">
        <thead>
          <tr>
            {columns.map((key) => (
              <th key={key}>
                <span className={styles.placeholder} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              {columns.map((key) => (
                <td key={key}>
                  <span className={styles.placeholder} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
