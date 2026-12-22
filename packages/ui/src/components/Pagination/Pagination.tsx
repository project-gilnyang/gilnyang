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

  // native disabled 전환으로 현재 초점이 빠지지 않도록 탭 순서와 실행을 함께 제어한다.
  function buttonProps(target: number) {
    const blocked = disabled || target < 1 || target > pageCount;
    return {
      'aria-disabled': blocked || undefined,
      tabIndex: blocked ? -1 : undefined,
      onClick: () => {
        if (!blocked && target !== current) onPageChange(target);
      },
    };
  }

  return (
    <nav aria-label={ariaLabel} className={clsx(styles.root, className)}>
      <button
        type="button"
        className={styles.page}
        aria-label="이전 페이지"
        {...buttonProps(current - 1)}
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
            {...buttonProps(item)}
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
        {...buttonProps(current + 1)}
      >
        <span aria-hidden="true" className={styles.arrow}>
          ›
        </span>
      </button>
    </nav>
  );
}
