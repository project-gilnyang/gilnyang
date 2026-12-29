// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 활동 알림 목록 (`MY9`·`MY10`)
// 📍 이 파일: apps/web/src/features/notifications/components/ActivityNotificationList.tsx
// 🔨 상태: 구현(2026-12-30) — 불러오는 중(스켈레톤)·오류(다시 시도)·빈 화면(`MY10`)·무한 스크롤.
// 🔗 협력 및 연결 — hooks/useNotifications.ts, NotificationRow.tsx. 무한 스크롤 방식은 E의 NoticeList와 같아요.
// 📚 근거 — 정책 01 §6.5
// ══════════════════════════════════════════════════════════════
'use client';

import { useEffect, useRef } from 'react';

import { EmptyState, ErrorState, Skeleton } from '@gilnyang/ui';

import { ACTIVITY_EMPTY } from '../constants';
import { useActivityNotifications, useNotificationClick } from '../hooks/useNotifications';
import { NotificationRow } from './NotificationRow';
import * as styles from './NotificationsPage.css';

function LoadingRows({ count }: { count: number }) {
  return (
    <div className={styles.loading} aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.row} aria-hidden>
          <Skeleton variant="circle" width={40} />
          <div className={styles.text}>
            <Skeleton height={18} width="75%" />
            <Skeleton height={16} width="50%" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ActivityNotificationList() {
  const query = useActivityNotifications();
  const { open, checkingId } = useNotificationClick();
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

  const items =
    query.isSuccess || query.isFetchNextPageError
      ? query.data?.pages.flatMap((page) => page.items)
      : undefined;
  const retry = isError ? (
    <ErrorState
      retrying={isFetching}
      onRetry={() => void (query.isFetchNextPageError ? fetchNextPage() : query.refetch())}
    />
  ) : null;

  if (!items) return retry ?? <LoadingRows count={5} />;

  if (!items.length) {
    return (
      retry ?? (
        <div className={styles.empty}>
          <span aria-hidden className={styles.bell}>
            {ACTIVITY_EMPTY.emoji}
          </span>
          <EmptyState title={ACTIVITY_EMPTY.title} description={ACTIVITY_EMPTY.description} />
        </div>
      )
    );
  }

  return (
    <>
      <ul className={styles.list}>
        {items.map((item) => (
          <NotificationRow
            key={item.id}
            item={item}
            disabled={checkingId !== null}
            onOpen={(target) => void open(target)}
          />
        ))}
      </ul>
      {query.isFetchingNextPage ? <LoadingRows count={2} /> : retry}
      <div ref={sentinelRef} className={styles.sentinel} aria-hidden />
    </>
  );
}
