'use client';

// 담당 E · MY9-1. 헤더와 탭 전환은 A의 알림함에서 제공한다.
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { NoticeItemDto } from '@gilnyang/api/user';
import { toKst } from '@gilnyang/shared';
import { EmptyState, ErrorState, Skeleton } from '@gilnyang/ui';
import { useNotices } from '../hooks/useNotices';
import { noticeHref } from '../utils/notice-params';
import * as styles from './NoticesPage.css';

export function NoticeList() {
  const query = useNotices();
  const { hasNextPage, isFetching, isError, fetchNextPage } = query;
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = sentinelRef.current;
    if (!element || !hasNextPage || isFetching || isError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage({ cancelRefetch: false });
      },
      { rootMargin: '300px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);

  return (
    <>
      <NoticeListView
        items={
          query.isSuccess || query.isFetchNextPageError
            ? query.data?.pages.flatMap((page) => page.items)
            : undefined
        }
        loadingMore={query.isFetchingNextPage}
        retrying={isFetching}
        onRetry={
          isError
            ? () => void (query.isFetchNextPageError ? fetchNextPage() : query.refetch())
            : undefined
        }
      />
      <div ref={sentinelRef} className={styles.sentinel} aria-hidden />
    </>
  );
}

function LoadingRows({ count }: { count: number }) {
  return (
    <div className={styles.loading} aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.row}>
          <Skeleton variant="circle" width={40} />
          <div className={styles.text}>
            <Skeleton height={18} width="75%" />
            <Skeleton height={16} width={82} />
          </div>
        </div>
      ))}
    </div>
  );
}

interface ListProps {
  items?: NoticeItemDto[];
  loadingMore?: boolean;
  onRetry?: () => void;
  retrying?: boolean;
  href?: (id: number) => string;
}

export function NoticeListView({
  items,
  loadingMore,
  onRetry,
  retrying,
  href = noticeHref,
}: ListProps) {
  const error = onRetry && <ErrorState onRetry={onRetry} retrying={retrying} />;
  if (!items) return error ?? <LoadingRows count={5} />;
  if (!items.length)
    return (
      error ?? (
        <div className={styles.empty}>
          <span aria-hidden className={styles.megaphone}>
            📢
          </span>
          <EmptyState
            title="아직 공지가 없어요"
            description="새 소식이 생기면 여기서 알려 드려요."
          />
        </div>
      )
    );
  return (
    <>
      <ul className={styles.list}>
        {items.map(({ id, title, createdAt, isRead }) => (
          <li key={id}>
            <Link href={href(id)} prefetch={false} className={styles.row}>
              <span className={styles.icon} aria-hidden>
                📢
              </span>
              <span className={styles.text}>
                {isRead ? <span>{title}</span> : <strong>{title}</strong>}
                <time dateTime={createdAt} className={styles.date}>
                  {toKst(createdAt).format('YYYY.MM.DD')}
                </time>
              </span>
              {!isRead && <span role="img" aria-label="읽지 않음" className={styles.dot} />}
            </Link>
          </li>
        ))}
      </ul>
      {loadingMore ? <LoadingRows count={2} /> : error}
    </>
  );
}
