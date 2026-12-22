// 담당 E · Figma 1005:1051. 조회 조건과 페이지 상태는 화면에서 소유한다.
import clsx from 'clsx';

import { getPagination } from './page-numbers';
import * as styles from './Pagination.css';

export interface PaginationProps {
  totalCount: number;
  page: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function Pagination({
  totalCount,
  page,
  onPageChange,
  disabled = false,
  ariaLabel = '목록 페이지',
  className,
}: PaginationProps) {
  const { pageCount, current, items } = getPagination(totalCount, page);
  if (pageCount === 0) return null;

  return (
    <nav aria-label={ariaLabel} className={clsx(styles.root, className)}>
      <button
        type="button"
        className={styles.page}
        aria-label="이전 페이지"
        disabled={disabled || current === 1}
        onClick={() => onPageChange(current - 1)}
      >
        <span aria-hidden="true" className={styles.arrow}>
          ‹
        </span>
      </button>
      {items.map((item) =>
        typeof item === 'number' ? (
          <button
            key={item}
            type="button"
            className={styles.page}
            aria-label={`${item}페이지`}
            aria-current={item === current ? 'page' : undefined}
            disabled={disabled}
            onClick={() => {
              if (item !== current) onPageChange(item);
            }}
          >
            {item}
          </button>
        ) : (
          <span key={item} aria-hidden="true" className={styles.slot}>
            …
          </span>
        ),
      )}
      <button
        type="button"
        className={styles.page}
        aria-label="다음 페이지"
        disabled={disabled || current === pageCount}
        onClick={() => onPageChange(current + 1)}
      >
        <span aria-hidden="true" className={styles.arrow}>
          ›
        </span>
      </button>
    </nav>
  );
}
