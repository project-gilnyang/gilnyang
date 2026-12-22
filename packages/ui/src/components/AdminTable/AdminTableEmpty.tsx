import clsx from 'clsx';

import { EmptyState } from '../EmptyState';
import * as styles from './AdminTable.css';

export interface AdminTableEmptyProps {
  message: string;
  className?: string;
}

export function AdminTableEmpty({ message, className }: AdminTableEmptyProps) {
  return (
    <EmptyState
      className={clsx(styles.empty, className)}
      title={<span className={styles.message}>{message}</span>}
    />
  );
}
